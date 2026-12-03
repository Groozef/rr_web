import { NextResponse } from 'next/server';
import { ADMIN_COOKIE } from '@/server/admin';
import { sameOrigin } from '@/server/antispam';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Запрос отклонён' }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
