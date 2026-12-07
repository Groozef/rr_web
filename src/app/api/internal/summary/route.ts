import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { bearerOk } from '@/server/secrets';
import { buildSummary } from '@/lib/summary';

export const dynamic = 'force-dynamic';

// Закрытая сводка для Telegram-бота (Mini App «Сегодня»). Доступ: Authorization: Bearer <SITE_API_SECRET>.
// Персональные данные клиентов наружу не отдаём: только имя, мероприятие, число гостей и сумма.
export async function GET(req: Request) {
  if (!bearerOk(req, 'SITE_API_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const [leads, contracts, events] = await Promise.all([
    db.lead.findMany({ where: { createdAt: { gte: new Date(Date.now() - 90 * 86_400_000) } }, select: { id: true, name: true, eventId: true, guests: true, total: true, status: true, createdAt: true }, take: 1000 }),
    db.contract.findMany({ where: { status: 'signed' }, select: { signerName: true, terms: true, leadId: true }, take: 500 }),
    db.eventType.findMany({ select: { id: true, name: true } }),
  ]);
  // «Блюда выбраны» = анкета заполнена или заявка уже в работе/подтверждена (picks есть у любой заявки, по нему не определить)
  const withMenu = await db.lead.findMany({ where: { id: { in: contracts.flatMap((c) => (c.leadId ? [c.leadId] : [])) }, status: { in: ['form_filled', 'in_work', 'confirmed'] } }, select: { id: true } });
  const ev = new Map(events.map((e) => [e.id, e.name]));
  const summary = buildSummary(leads.map((l) => ({ ...l, event: ev.get(l.eventId) ?? l.eventId })), contracts, new Date(), new Set(withMenu.map((l) => l.id)));
  return NextResponse.json({ ok: true, ...summary });
}
