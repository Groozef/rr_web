import { NextResponse } from 'next/server';
import { bearerOk } from '@/server/secrets';
import { fetchCallLeads } from '@/server/calls';
import { buildCallList } from '@/lib/calllist';
import { CALL_SLOTS } from '@/lib/callslots';

export const dynamic = 'force-dynamic';

// «Кому звонить» для Telegram-бота. Доступ: Authorization: Bearer <SITE_API_SECRET>. Телефоны отдаём: бот закрытый, только владельцам.
export async function GET(req: Request) {
  if (!bearerOk(req, 'SITE_API_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const { today, cur, missed, upcoming } = buildCallList(await fetchCallLeads());
  const row = (l: (typeof missed)[number]) => ({ id: l.id, name: l.name, phone: l.phone, event: l.event.name, guests: l.guests, day: l.callDay, slot: l.callSlot, result: l.callResult });
  return NextResponse.json({
    ok: true, today, current: cur,
    slots: CALL_SLOTS.map((s) => ({ id: s.id, from: s.from, to: s.to, label: s.label })),
    missed: missed.map(row),
    upcoming: upcoming.filter((l) => l.callDay === today).map(row),
    tomorrow: upcoming.filter((l) => l.callDay !== today).length,
  });
}
