// События воронки → уведомления в Telegram. Вызываются из заявки, анкеты и подписания договора.
// Уведомление никогда не ломает основное действие: ошибки глотаем, ждём не дольше 2,5 с (на serverless фоновая работа обрывается).
import { db } from './db';
import { esc, notify, openApp, siteUrl } from './telegram';
import { fmt } from '@/lib/pricing';
import { crm } from './integrations';

async function safe(task: () => Promise<unknown>) {
  try {
    await Promise.race([task(), new Promise((r) => setTimeout(r, 2500))]);
  } catch (e) {
    console.error('[events] notify failed', e instanceof Error ? e.message : e);
  }
}

const VIA: Record<string, string> = { whatsapp: 'WhatsApp', telegram: 'Telegram', viber: 'Viber', call: 'только звонки' };
const viaText = (v?: string | null) => (v ?? 'whatsapp').split(',').map((x) => VIA[x] ?? x).join(', ');

/** Новая заявка с сайта: менеджерам и руководителю, с кнопками «взять» и «открыть». */
export function onNewLead(l: { id: string; name: string; phone: string; event: string; eventNote?: string; guests: number; total: number; set: string; via: string }) {
  return safe(() => notify(
    `🆕 <b>Новая заявка</b>\n${esc(l.name)} · ${esc(l.phone)}\n${esc(l.event)}${l.eventNote ? ` (${esc(l.eventNote)})` : ''} · ${l.guests} гостей · ${esc(l.set)}\nИтого ≈ ${fmt(l.total)}\nСвязь: ${esc(viaText(l.via))}`,
    { rows: [[{ text: '✅ Взять в работу', data: `take:${l.id}` }], [openApp('Открыть заявку', `/admin/leads/${l.id}`)]] },
  ));
}

/** Клиент заполнил анкету. */
export function onFormFilled(leadId: string) {
  return safe(async () => {
    const l = await db.lead.findUnique({ where: { id: leadId }, select: { name: true, phone: true, guests: true, total: true } });
    if (!l) return;
    const full = await db.lead.findUnique({ where: { id: leadId }, select: { crmId: true } });
    if (full?.crmId) await crm.addNote(full.crmId, `Анкета заполнена клиентом. ${l.guests} гостей, итого ≈ ${fmt(l.total)}. Подробности: ${siteUrl()}/admin/leads/${leadId}`);
    await notify(`📝 <b>Анкета заполнена</b>\n${esc(l.name)} · ${esc(l.phone)}\n${l.guests} гостей · ≈ ${fmt(l.total)}`, { rows: [[openApp('Открыть заявку', `/admin/leads/${leadId}`)]] });
  });
}

/** Договор подписан клиентом: руководителю и менеджерам. */
export function onContractSigned(contractId: string) {
  return safe(async () => {
    const c = await db.contract.findUnique({ where: { id: contractId }, select: { signerName: true, leadId: true, terms: true } });
    if (!c) return;
    const t = (c.terms ?? {}) as { total?: number; eventDate?: string };
    if (c.leadId) {
      const lead = await db.lead.findUnique({ where: { id: c.leadId }, select: { crmId: true } });
      if (lead?.crmId) {
        await crm.addNote(lead.crmId, `Договор подписан клиентом (${c.signerName ?? ''}). Сумма ${t.total ? fmt(t.total) : '—'}, дата ${t.eventDate ?? '—'}. Нужно принять аванс.`);
        if (t.total) await crm.setPrice(lead.crmId, t.total);
      }
    }
    await notify(`✍️ <b>Договор подписан</b>\n${esc(c.signerName ?? '')}${t.total ? ` · ${fmt(t.total)}` : ''}${t.eventDate ? ` · ${esc(t.eventDate)}` : ''}\nНужно принять аванс.`, {
      rows: [[openApp('Открыть договор', `/admin/contracts/${contractId}`)]],
    });
  });
}
