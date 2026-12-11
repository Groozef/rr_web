import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { fetchBanquetOrders, iikoEnabled } from '@/server/iiko';
import { onBanquetPaid } from '@/server/events';
import { matchPaid, type LeadRef } from '@/lib/iikomatch';

export const dynamic = 'force-dynamic';

/**
 * Раз в сутки (Vercel Cron): смотрит оплаченные банкеты в iiko за последние 10 дней и закрывает сделку:
 * заметка в amoCRM, этап «Банкет проведён» (AMO_STAGE_DONE), сообщение владельцу. Повторно один заказ не обрабатывается.
 * Защита: Vercel присылает Authorization: Bearer $CRON_SECRET.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!iikoEnabled()) return NextResponse.json({ skipped: 'iiko не подключён (IIKO_BASE, IIKO_LOGIN, IIKO_PASSWORD)' });

  const day = (d: Date) => d.toISOString().slice(0, 10);
  const orders = await fetchBanquetOrders(day(new Date(Date.now() - 10 * 86_400_000)), day(new Date()));
  if (!orders) return NextResponse.json({ error: 'iiko не ответил' }, { status: 502 });

  const [leads, contracts] = await Promise.all([
    db.lead.findMany({ where: { createdAt: { gte: new Date(Date.now() - 400 * 86_400_000) } }, select: { id: true, phone: true, crmId: true, name: true, date: true }, take: 3000 }),
    db.contract.findMany({ where: { status: 'signed', leadId: { not: null } }, select: { leadId: true, terms: true }, take: 2000 }),
  ]);
  const dateByLead = new Map(contracts.map((c) => [c.leadId!, ((c.terms ?? {}) as { eventDate?: string }).eventDate ?? null]));
  const refs: LeadRef[] = leads.map((l) => ({ id: l.id, phone: l.phone, crmId: l.crmId, name: l.name, eventDate: dateByLead.get(l.id) ?? (l.date ? l.date.toISOString().slice(0, 10) : null) }));

  let done = 0;
  for (const m of matchPaid(orders, refs)) {
    const seen = await db.adminLog.findFirst({ where: { action: 'iiko_paid', target: m.order.id }, select: { id: true } });
    if (seen) continue;
    await db.adminLog.create({ data: { action: 'iiko_paid', target: m.order.id, detail: `${m.lead.name}: ${m.order.sum} ₸, ${m.order.guests} гостей, ${m.order.date}`, actor: 'iiko' } });
    await onBanquetPaid(m.lead, m.order);
    done++;
  }
  return NextResponse.json({ ok: true, orders: orders.length, closed: done });
}
