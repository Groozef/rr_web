import { NextResponse } from 'next/server';
import { guard } from '@/server/antispam';
import { ADMIN_COOKIE, adminConfigured, makeSession, passwordOk } from '@/server/admin';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!adminConfigured()) return NextResponse.json({ error: 'Админка не настроена: задайте ADMIN_PASSWORD' }, { status: 503 });
  // защита от перебора пароля: 8 попыток за 15 минут с одного IP
  const blocked = await guard(req, { name: 'admin-login', limit: 8, windowSec: 900, maxBytes: 2_000 });
  if (blocked) return blocked;
  const body = await req.json().catch(() => null);
  if (!passwordOk(body?.password)) return NextResponse.json({ error: 'Неверный пароль' }, { status: 401 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, makeSession(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 3600 });
  return res;
}
