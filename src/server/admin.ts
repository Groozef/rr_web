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

/** Сессия: время.кто.подпись. «Кто» нужен журналу: вход по паролю или через Telegram (имя сотрудника). */
export function makeSession(actor = 'Пароль'): string {
  const ts = String(Date.now());
  const who = Buffer.from(actor.slice(0, 60)).toString('base64url');
  return `${ts}.${who}.${sign(`admin|${ts}|${who}`)}`;
}

/** Проверка cookie. Старый формат (время.подпись) тоже принимаем, чтобы никого не выбросило при обновлении. */
export function readSession(v?: string): { actor: string } | null {
  if (!adminConfigured() || !v) return null;
  const parts = v.split('.');
  let ts: string, who = '', sig: string, signed: string;
  if (parts.length === 2) { [ts, sig] = parts; signed = 'admin|' + ts; }
  else if (parts.length === 3) { [ts, who, sig] = parts; signed = `admin|${ts}|${who}`; }
  else return null;
  if (!ts || !sig || !/^[0-9]+$/.test(ts)) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(signed));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Date.now() - Number(ts) >= SESSION_MS) return null;
  return { actor: who ? Buffer.from(who, 'base64url').toString('utf8') : 'Пароль' };
}

export async function isAdmin(): Promise<boolean> {
  return !!readSession((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** Кто сейчас вошёл (для журнала). Вне запроса возвращает null. */
export async function adminActor(): Promise<string | null> {
  try {
    return readSession((await cookies()).get(ADMIN_COOKIE)?.value)?.actor ?? null;
  } catch {
    return null;
  }
}

/** Для маршрутов админки: запрос с нашего сайта и вошедший менеджер. Возвращает Response, если надо остановить. */
export async function requireAdmin(req: Request): Promise<Response | null> {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Запрос отклонён' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  return null;
}
