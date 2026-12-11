// События воронки: уведомления боту и заметки в amoCRM. Вызываются из заявки, анкеты и подписания договора.
// Ни то, ни другое никогда не ломает основное действие: ошибки глотаем.
import { db } from './db';
import { botNotify, siteUrl } from './bot';
import { crm } from './integrations';
import { fmt } from '@/lib/pricing';

/** Перевести сделку на этап, id которого задан переменной окружения (AMO_STAGE_SIGNED, AMO_STAGE_PREPAID, AMO_STAGE_DONE). Нет переменной — этап не трогаем. */
async function moveStage(crmId: string | null | undefined, envName: string) {
  const id = Number(process.env[envName]);
  if (crmId && Number.isInteger(id) && id > 0) await crm.setStage(crmId, id);
}

async function safe(task: () => Promise<unknown>) {
  try {
    await Promise.race([task(), new Promise((r) => setTimeout(r, 3000))]);
  } catch (e) {
    console.error('[events] failed', e instanceof Error ? e.message : e);
  }
}

/** Новая заявка с сайта. */
export function onNewLead(l: { id: string; name: string; phone: string; event: string; eventNote?: string; guests: number; total: number; set: string; hall?: string; via: string }) {
  // менеджеру сразу; владельцу тоже, если банкет крупный (порог настраивается BIG_EVENT_GUESTS)
  const big = l.guests >= Number(process.env.BIG_EVENT_GUESTS ?? 250);
  return safe(() => botNotify({
    to: big ? 'all' : 'managers',
    type: 'lead_new',
    lead: { id: l.id, name: l.name, phone: l.phone, event: l.event, eventNote: l.eventNote || undefined, guests: l.guests, set: l.set, hall: l.hall, total: l.total, via: l.via, source: 'сайт' },
    link: `${siteUrl()}/admin/leads/${l.id}`,
  }));
}

/** Заявка сохранена на сайте, но в amoCRM не попала: сообщаем владельцу, чтобы она не потерялась молча. */
export function onCrmFailed(l: { id: string; name: string }) {
  return safe(() => botNotify({
    type: 'info', title: 'Заявка не попала в amoCRM',
    text: `Заявка от «${l.name}» сохранена на сайте, но сделка в amoCRM не создана. Создайте сделку вручную или проверьте доступ amoCRM.`,
    link: `${siteUrl()}/admin/leads/${l.id}`,
  }));
}

/** Клиент заполнил анкету. */
export function onFormFilled(leadId: string) {
  return safe(async () => {
    const l = await db.lead.findUnique({ where: { id: leadId }, select: { name: true, phone: true, guests: true, total: true, crmId: true, eventId: true } });
    if (!l) return;
    if (l.crmId) await crm.addNote(l.crmId, `Анкета заполнена клиентом. ${l.guests} гостей, итого ≈ ${fmt(l.total)}. Подробности: ${siteUrl()}/admin/leads/${leadId}`);
    await botNotify({ to: 'managers', type: 'form_filled', lead: { id: leadId, name: l.name, phone: l.phone, guests: l.guests, total: l.total }, link: `${siteUrl()}/admin/leads/${leadId}` });
  });
}

/** Договор подписан клиентом. */
export function onContractSigned(contractId: string) {
  return safe(async () => {
    const c = await db.contract.findUnique({ where: { id: contractId }, select: { signerName: true, leadId: true, terms: true } });
    if (!c) return;
    const t = (c.terms ?? {}) as { total?: number; eventDate?: string; hallName?: string };
    if (c.leadId) {
      const lead = await db.lead.findUnique({ where: { id: c.leadId }, select: { crmId: true } });
      if (lead?.crmId) {
        await crm.addNote(lead.crmId, `Договор подписан клиентом (${c.signerName ?? ''}). Сумма ${t.total ? fmt(t.total) : '—'}, дата ${t.eventDate ?? '—'}. Нужно принять аванс.`);
        if (t.total) await crm.setPrice(lead.crmId, t.total);
        await moveStage(lead.crmId, 'AMO_STAGE_SIGNED');
      }
    }
    await botNotify({
      to: 'all',
      type: 'contract_signed',
      contract: { signer: c.signerName ?? 'Клиент', total: t.total, eventDate: t.eventDate ? t.eventDate.split('-').reverse().join('.') : undefined, hall: t.hallName },
      link: `${siteUrl()}/admin/contracts/${contractId}`,
    });
  });
}

/** Предоплата получена: владельцу и менеджеру в бота, заметка в сделку amoCRM. */
export function onPrepayment(paymentId: string) {
  return safe(async () => {
    const p = await db.payment.findUnique({ where: { id: paymentId } });
    if (!p) return;
    const c = await db.contract.findUnique({ where: { id: p.contractId }, select: { id: true, leadId: true } });
    const l = c?.leadId ? await db.lead.findUnique({ where: { id: c.leadId }, select: { name: true, crmId: true } }) : null;
    const { payMethodLabel } = await import('@/lib/payment');
    const text = `${l?.name ?? 'Клиент'}: предоплата ${fmt(p.amount)} (${payMethodLabel(p.method)}).`;
    if (l?.crmId) {
      await crm.addNote(l.crmId, `${text} Внёс: ${p.actor ?? 'менеджер'}.`);
      await moveStage(l.crmId, 'AMO_STAGE_PREPAID');
    }
    await botNotify({ to: 'all', type: 'info', title: 'Предоплата получена', text, link: `${siteUrl()}/admin/contracts/${p.contractId}` });
  });
}

/** Банкет оплачен в iiko: сделка закрывается сама, владелец получает сообщение. */
export function onBanquetPaid(lead: { id: string; name: string; crmId: string | null }, order: { sum: number; guests: number; date: string }) {
  return safe(async () => {
    const text = `${lead.name}: банкет ${order.date}, ${order.guests} гостей, оплачено в iiko ${fmt(order.sum)}.`;
    if (lead.crmId) {
      await crm.addNote(lead.crmId, `${text} Сделка закрыта автоматически.`);
      await moveStage(lead.crmId, 'AMO_STAGE_DONE');
    }
    await botNotify({ to: 'owners', type: 'info', title: 'Банкет оплачен в iiko', text, link: `${siteUrl()}/admin/leads/${lead.id}` });
  });
}

/** Менеджер на связи с клиентом (взял в работу или дозвонился): сделка идёт на этап «В диалоге» (AMO_STAGE_DIALOG). */
export function onLeadDialog(leadId: string) {
  return safe(async () => {
    const l = await db.lead.findUnique({ where: { id: leadId }, select: { crmId: true } });
    await moveStage(l?.crmId, 'AMO_STAGE_DIALOG');
  });
}
