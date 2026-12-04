// Защита форм и API от спама и накруток. Работает без внешних сервисов (счётчики в Postgres),
// а позже поверх можно включить Cloudflare (WAF, Turnstile): серверная проверка Turnstile уже встроена.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { db } from './db';

// ── Секрет и хэши ────────────────────────────────────────────────────────────
// Отдельная переменная не обязательна: берём ANTISPAM_SECRET, а если её нет, производный от строки подключения к БД
// (она есть во всех окружениях и одинакова между серверными инстансами).
const SECRET = createHash('sha256').update('rr-antispam|' + (process.env.ANTISPAM_SECRET ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? 'dev')).digest();
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const mac = (s: string) => createHmac('sha256', SECRET).update(s).digest('base64url');

export function clientIp(req: Request): string {
  const h = req.headers;
  const xff = h.get('x-forwarded-for')?.split(',')[0]?.trim();
  return xff || h.get('x-real-ip') || h.get('cf-connecting-ip') || 'unknown';
}
export const ipHash = (req: Request) => sha('ip|' + clientIp(req)).slice(0, 32);

// ── Лимиты (фиксированное окно) ──────────────────────────────────────────────
export async function hit(key: string, limit: number, windowSec: number): Promise<{ ok: boolean; retryAfter: number }> {
  const now = new Date();
  const row = await db.rateLimit.findUnique({ where: { key } });
  if (!row || now.getTime() - row.windowStart.getTime() > windowSec * 1000) {
    await db.rateLimit.upsert({ where: { key }, update: { windowStart: now, count: 1 }, create: { key, windowStart: now, count: 1 } });
    if (Math.random() < 0.02) void db.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(now.getTime() - 2 * 86400_000) } } }).catch(() => {});
    return { ok: true, retryAfter: 0 };
  }
  if (row.count >= limit) return { ok: false, retryAfter: Math.ceil((row.windowStart.getTime() + windowSec * 1000 - now.getTime()) / 1000) };
  await db.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  return { ok: true, retryAfter: 0 };
}

const tooMany = (retryAfter: number, msg = 'Слишком много запросов. Попробуйте позже.') =>
  NextResponse.json({ error: msg }, { status: 429, headers: { 'Retry-After': String(Math.max(1, retryAfter)) } });

/** Запрос должен идти с нашего сайта (Origin или Referer совпадает с Host). */
export function sameOrigin(req: Request): boolean {
  // Заголовок выставляет сам браузер, страница его подделать не может (при политике no-referrer Origin приходит как «null»)
  const site = req.headers.get('sec-fetch-site');
  if (site === 'same-origin') return true;
  if (site === 'cross-site' || site === 'same-site') return false;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  const src = req.headers.get('origin') ?? req.headers.get('referer');
  if (!host || !src) return false;
  try { return new URL(src).host === host; } catch { return false; }
}

/** Ограничение размера тела запроса по Content-Length (если заголовка нет, проверим после чтения). */
export function tooBig(req: Request, maxBytes: number) {
  const len = Number(req.headers.get('content-length') ?? 0);
  return len > maxBytes;
}

/**
 * Общая защита маршрута: источник запроса, лимит по IP. Возвращает Response, если запрос надо остановить.
 * limit/windowSec — для данного IP; name различает маршруты.
 */
export async function guard(req: Request, opts: { name: string; limit: number; windowSec: number; origin?: boolean; maxBytes?: number }): Promise<Response | null> {
  if (opts.origin !== false && !sameOrigin(req)) return NextResponse.json({ error: 'Запрос отклонён' }, { status: 403 });
  if (opts.maxBytes && tooBig(req, opts.maxBytes)) return NextResponse.json({ error: 'Слишком большой запрос' }, { status: 413 });
  const r = await hit(`${opts.name}:ip:${ipHash(req)}`, opts.limit, opts.windowSec);
  return r.ok ? null : tooMany(r.retryAfter);
}

// ── Токен формы: подписан, нельзя отправить раньше чем через MIN_FILL_MS, живёт MAX_AGE_MS, одноразовый ──
export const MIN_FILL_MS = 2500;
const MAX_AGE_MS = 2 * 3600_000;
export function issueFormToken(): string {
  const ts = String(Date.now());
  const nonce = randomBytes(8).toString('base64url'); // два токена в одну миллисекунду не совпадут
  return `${ts}.${nonce}.${mac(`form|${ts}|${nonce}`)}`;
}
export async function verifyFormToken(token: unknown): Promise<'ok' | 'bad' | 'fast' | 'old' | 'used'> {
  if (typeof token !== 'string') return 'bad';
  const [ts, nonce, sig] = token.split('.');
  if (!ts || !nonce || !sig || !/^\d+$/.test(ts)) return 'bad';
  const expect = mac(`form|${ts}|${nonce}`);
  const a = Buffer.from(sig), b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return 'bad';
  const age = Date.now() - Number(ts);
  if (age < MIN_FILL_MS) return 'fast';
  if (age > MAX_AGE_MS) return 'old';
  const once = await hit('tok:' + sha(token).slice(0, 32), 1, MAX_AGE_MS / 1000); // повторно тот же токен использовать нельзя
  return once.ok ? 'ok' : 'used';
}

// ── Cloudflare Turnstile (включается переменной TURNSTILE_SECRET) ────────────
export const turnstileEnabled = () => !!process.env.TURNSTILE_SECRET;
export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  if (typeof token !== 'string' || !token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET!, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return !!data.success;
  } catch { return false; }
}

// ── Проверка полей ───────────────────────────────────────────────────────────
/** Приводит телефон к +7XXXXXXXXXX (Казахстан/Россия) или +NNN… (другие страны). null — не похож на номер. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let d = raw.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('8')) d = '7' + d.slice(1);
  if (d.length === 10 && d.startsWith('7')) d = '7' + d; // 7xxxxxxxxx → +77xxxxxxxxx
  if (d.length < 10 || d.length > 15) return null;
  if (/^(\d)\1+$/.test(d)) return null; // 00000000000
  if ('01234567890123456789'.includes(d) || '98765432109876543210'.includes(d)) return null; // 1234567890
  return '+' + d;
}

const BAD_NAME = /(https?:|www\.|\.com\b|\.ru\b|\.kz\b|@|<|>|\bselect\b|\bunion\b|\bscript\b)/i;
/** Имя: 2–60 символов, буквы/пробелы/дефис/апостроф, без ссылок и тегов. */
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const n = raw.replace(/\s+/g, ' ').trim();
  if (n.length < 2 || n.length > 60) return null;
  if (BAD_NAME.test(n)) return null;
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(n)) return null;
  return n;
}
