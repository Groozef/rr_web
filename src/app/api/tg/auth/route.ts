import { NextResponse } from 'next/server';
import { guard } from '@/server/antispam';
import { ADMIN_COOKIE, adminConfigured, makeSession } from '@/server/admin';
import { findTgUser, verifyInitData } from '@/server/telegram';

export const dynamic = 'force-dynamic';

// Вход в мини-приложение: Telegram присылает подписанные данные, мы проверяем подпись и выдаём сессию менеджера.
export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !adminConfigured()) return NextResponse.json({ error: 'Вход через Telegram не настроен' }, { status: 503 });
  const blocked = await guard(req, { name: 'tg-auth', limit: 30, windowSec: 900, maxBytes: 4_000 });
  if (blocked) return blocked;
  const body = await req.json().catch(() => null);
  const id = verifyInitData(String(body?.initData ?? ''), token);
  if (!id) return NextResponse.json({ error: 'Не удалось проверить Telegram. Откройте приложение из бота.' }, { status: 401 });
  const user = await findTgUser(id.id, id.name);
  if (!user) return NextResponse.json({ error: 'Вас нет в списке сотрудников. Передайте руководителю ваш Telegram ID: ' + id.id }, { status: 403 });

  const res = NextResponse.json({ ok: true, name: user.name, role: user.role });
  res.cookies.set(ADMIN_COOKIE, makeSession(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 3600 });
  return res;
}
