import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { bearerOk } from '@/server/secrets';
import { onLeadDialog } from '@/server/events';

export const dynamic = 'force-dynamic';

// Закрытый вход для Telegram-бота (rr_telegram_app): действия с заявкой по кнопкам в чате.
// Доступ: Authorization: Bearer <SITE_API_SECRET>. Пока секрета нет, закрыто.
export async function POST(req: Request) {
  if (!bearerOk(req, 'SITE_API_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const b = await req.json().catch(() => null);
  const id = typeof b?.id === 'string' ? b.id.slice(0, 40) : '';
  if (!id || b?.action !== 'take') return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });

  const lead = await db.lead.findUnique({ where: { id }, select: { name: true, status: true } });
  if (!lead) return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });
  // взять в работу можно новую заявку или ту, которой отправлена анкета
  const res = await db.lead.updateMany({ where: { id, status: { in: ['new', 'form_sent'] } }, data: { status: 'in_work' } });
  if (res.count === 1) await onLeadDialog(id);
  return NextResponse.json({ ok: true, taken: res.count === 1, name: lead.name, status: res.count === 1 ? 'in_work' : lead.status });
}
