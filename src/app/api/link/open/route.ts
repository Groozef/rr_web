import { NextResponse } from 'next/server';
import { guard } from '@/server/antispam';
import { claimLink, claimCookieName, peekLinkInfo } from '@/server/links';

export const dynamic = 'force-dynamic';

// Нажатие «Открыть» на странице одноразовой ссылки: ссылку «забирает» этот браузер.
export async function POST(req: Request) {
  const blocked = await guard(req, { name: 'open', limit: 40, windowSec: 3600, maxBytes: 2_000 });
  if (blocked) return blocked;
  const form = await req.formData().catch(() => null);
  const token = String(form?.get('token') ?? '');
  const origin = new URL(req.url).origin;

  // ссылки для входа в админку открываются только на своей странице
  if ((await peekLinkInfo(token)).kind === 'admin') return NextResponse.redirect(`${origin}/s/${encodeURIComponent(token)}`, 303);
  const res = await claimLink(token);
  if (!res.ok) return NextResponse.redirect(`${origin}/s/${encodeURIComponent(token)}`, 303);

  const out = NextResponse.redirect(`${origin}/v/${res.id}`, 303);
  out.cookies.set(claimCookieName(res.id), res.secret, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.max(60, Math.floor((res.expiresAt.getTime() - Date.now()) / 1000)),
  });
  out.headers.set('Cache-Control', 'no-store');
  out.headers.set('Referrer-Policy', 'no-referrer');
  return out;
}
