import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { bearerOk } from '@/server/secrets';
import { maskPhone, matchesQuery, type SearchDoc } from '@/lib/search';

export const dynamic = 'force-dynamic';

// Поиск для Telegram-бота: POST {scope: 'contracts' | 'leads', q}. Доступ: Authorization: Bearer <SITE_API_SECRET>.
// Какая роль что вправе искать, решает бот. Телефон наружу отдаём только масками (последние 4 цифры), ИИН не отдаём совсем.
type Terms = { customerName?: string; customerPhone?: string; customerIin?: string; eventDate?: string; hallName?: string; total?: number; guests?: number; eventName?: string };
const ru = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('.') : '');

export async function POST(req: Request) {
  if (!bearerOk(req, 'SITE_API_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const b = await req.json().catch(() => null) as { scope?: unknown; q?: unknown } | null;
  const q = typeof b?.q === 'string' ? b.q.trim().slice(0, 60) : '';
  if (b?.scope === 'contracts') {
    const rows = await db.contract.findMany({ orderBy: { createdAt: 'desc' }, take: 500, select: { id: true, status: true, signedAt: true, terms: true } });
    const items = rows.map((c) => ({ c, t: (c.terms ?? {}) as Terms }))
      .filter(({ t }) => {
        const doc: SearchDoc = { text: [t.customerName ?? '', t.hallName ?? '', t.eventName ?? ''], phones: [t.customerPhone ?? ''], ids: [t.customerIin ?? ''], dates: [t.eventDate ?? ''] };
        return matchesQuery(doc, q);
      })
      .slice(0, 20)
      .map(({ c, t }) => ({ id: c.id, status: c.status, name: t.customerName ?? '', phone: maskPhone(t.customerPhone ?? ''), date: ru(t.eventDate), hall: t.hallName ?? '', guests: t.guests ?? 0, total: t.total ?? 0, signedAt: c.signedAt?.toISOString() ?? null }));
    return NextResponse.json({ ok: true, items });
  }
  if (b?.scope === 'leads') {
    const [rows, events] = await Promise.all([
      db.lead.findMany({ where: { status: { notIn: ['archived', 'cancelled'] } }, orderBy: { createdAt: 'desc' }, take: 500, select: { id: true, name: true, phone: true, eventId: true, guests: true, total: true, status: true, date: true, createdAt: true } }),
      db.eventType.findMany({ select: { id: true, name: true } }),
    ]);
    const ev = new Map(events.map((e) => [e.id, e.name]));
    const items = rows.filter((l) => {
      const doc: SearchDoc = { text: [l.name, ev.get(l.eventId) ?? ''], phones: [l.phone], ids: [], dates: l.date ? [l.date.toISOString().slice(0, 10)] : [] };
      return matchesQuery(doc, q);
    }).slice(0, 20).map((l) => ({ id: l.id, name: l.name, phone: maskPhone(l.phone), event: ev.get(l.eventId) ?? '', guests: l.guests, total: l.total, status: l.status, date: l.date ? ru(l.date.toISOString().slice(0, 10)) : '', createdAt: l.createdAt.toISOString() }));
    return NextResponse.json({ ok: true, items });
  }
  return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });
}
