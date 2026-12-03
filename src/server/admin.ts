// Вход менеджера. Пароль задаётся переменной ADMIN_PASSWORD (в Vercel и в .env).
// Пока пароль не задан, админка закрыта целиком. Сессия: подписанная cookie на 8 часов.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { sameOrigin } from './antispam';

export const ADMIN_COOKIE = 'rr_admin';
const SESSION_MS = 8 * 3600_000;

export const adminConfigured = () => !!process.env.ADMIN_PASSWORD;
/** Подписание договоров включается отдельно, после проверки шаблона юристом. */
export const contractsEnabled = () => process.env.CONTRACTS_ENABLED === '1';

const key = () => createHash('sha256').update('rr-admin|' + (process.env.ADMIN_SESSION_SECRET ?? process.env.ADMIN_PASSWORD ?? '')).digest();
const sign = (s: string) => createHmac('sha256', key()).update(s).digest('base64url');
const digest = (s: string) => createHash('sha256').update(s).digest();

export function passwordOk(input: unknown): boolean {
  if (!adminConfigured() || typeof input !== 'string') return false;
  return timingSafeEqual(digest(input), digest(process.env.ADMIN_PASSWORD!));
}

export function makeSession(): string {
  const ts = String(Date.now());
  return `${ts}.${sign('admin|' + ts)}`;
}

function sessionValid(v?: string): boolean {
  if (!adminConfigured() || !v) return false;
  const [ts, sig] = v.split('.');
  if (!ts || !sig || !/^\d+$/.test(ts)) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign('admin|' + ts));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  return Date.now() - Number(ts) < SESSION_MS;
}

export async function isAdmin(): Promise<boolean> {
  return sessionValid((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** Для маршрутов админки: запрос с нашего сайта и вошедший менеджер. Возвращает Response, если надо остановить. */
export async function requireAdmin(req: Request): Promise<Response | null> {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Запрос отклонён' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  return null;
}
