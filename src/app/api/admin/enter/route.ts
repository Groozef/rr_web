import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { guard } from '@/server/antispam';
import { ADMIN_COOKIE, adminConfigured, makeSession } from '@/server/admin';
import { claimLink } from '@/server/links';
import { logAdmin } from '@/server/adminlog';

export const dynamic = 'force-dynamic';

const back = (req: Request, to: string) => NextResponse.redirect(new URL(to, req.url), 303);

// Вход по одноразовой ссылке из Telegram. Ссылку «забирает» тот, кто нажал кнопку на странице входа:
// превью в мессенджере её не сжигает, а второй человек по той же ссылке уже не войдёт.
export async function POST(req: Request) {
  if (!adminConfigured()) return back(req, '/admin');
  const blocked = await guard(req, { name: 'admin-enter', limit: 20, windowSec: 900, origin: true, maxBytes: 2_000 });
  if (blocked) return blocked;
  const form = await req.formData().catch(() => null);
  const token = typeof form?.get('token') === 'string' ? (form!.get('token') as string) : '';
  const r = await claimLink(token);
  if (!r.ok) return back(req, `/admin/enter?t=${encodeURIComponent(token)}`);
  const link = await db.shareLink.findUnique({ where: { id: r.id } });
  if (link?.kind !== 'admin') return back(req, '/admin');
  const actor = ((link.payload ?? {}) as { actor?: string }).actor ?? 'Telegram';
  const res = back(req, '/admin');
  res.cookies.set(ADMIN_COOKIE, makeSession(actor), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 3600 });
  await db.shareLink.update({ where: { id: r.id }, data: { consumedAt: new Date() } });
  await logAdmin('Вход через Telegram', null, actor);
  return res;
}
