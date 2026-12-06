// Telegram: уведомления руководителю и менеджерам, вход в мини-приложение по подписи Telegram (без паролей).
// Токен бота задаётся переменной TELEGRAM_BOT_TOKEN. Пока её нет, всё работает «вхолостую» и не падает.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { db } from './db';

export const tgEnabled = () => !!process.env.TELEGRAM_BOT_TOKEN;
export const siteUrl = () => (process.env.SITE_URL ?? 'https://rr-web-gamma.vercel.app').replace(/\/$/, '');

type Button = { text: string; data?: string; webApp?: string };

async function call(method: string, body: unknown) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => null);
    if (!res.ok) console.error('[telegram]', method, res.status, j?.description);
    return j;
  } catch (e) {
    console.error('[telegram] network', method, e instanceof Error ? e.message : e);
    return null;
  }
}

const keyboard = (rows?: Button[][]) =>
  rows && { inline_keyboard: rows.map((r) => r.map((b) => (b.webApp ? { text: b.text, web_app: { url: b.webApp } } : { text: b.text, callback_data: b.data ?? 'noop' }))) };

/** Отправка сообщения. Никогда не бросает исключение: уведомление не должно ломать заявку. */
export async function tgSend(chatId: string, text: string, rows?: Button[][]) {
  return call('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: keyboard(rows) });
}
export const tgAnswer = (callbackId: string, text?: string) => call('answerCallbackQuery', { callback_query_id: callbackId, text });
export const tgEdit = (chatId: string, messageId: number, text: string) =>
  call('editMessageText', { chat_id: chatId, message_id: messageId, text, parse_mode: 'HTML' });

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Сообщение всем активным пользователям нужных ролей. */
export async function notify(text: string, opts: { roles?: string[]; rows?: Button[][] } = {}) {
  if (!tgEnabled()) return;
  const users = await db.tgUser.findMany({ where: { active: true, ...(opts.roles ? { role: { in: opts.roles } } : {}) } });
  await Promise.all(users.map((u) => tgSend(u.telegramId, text, opts.rows)));
}

/** Кнопка, открывающая мини-приложение на нужной странице. */
export const openApp = (label: string, path: string): Button => ({ text: label, webApp: `${siteUrl()}/tg?next=${encodeURIComponent(path)}` });

// ── Вход в мини-приложение ──────────────────────────────────────────────────
/**
 * Проверка подписи initData (как описано в документации Telegram Mini Apps):
 * secret = HMAC_SHA256("WebAppData", bot_token); hash = HMAC_SHA256(secret, строка из отсортированных пар key=value).
 */
export function verifyInitData(initData: string, botToken: string, maxAgeSec = 86400, now = Date.now()): { id: string; name: string } | null {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const check = [...params.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calc = createHmac('sha256', secret).update(check).digest('hex');
  const a = Buffer.from(calc), b = Buffer.from(hash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const auth = Number(params.get('auth_date'));
  if (!Number.isFinite(auth) || now / 1000 - auth > maxAgeSec) return null;
  try {
    const u = JSON.parse(params.get('user') ?? '');
    if (!u?.id) return null;
    return { id: String(u.id), name: [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username || String(u.id) };
  } catch { return null; }
}

/** Руководители, заданные переменной окружения (чтобы войти в самый первый раз): TELEGRAM_OWNER_IDS=123,456 */
const bootstrapOwners = () => (process.env.TELEGRAM_OWNER_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);

/** Активный пользователь по Telegram ID. Руководитель из переменной создаётся при первом входе. */
export async function findTgUser(telegramId: string, name: string) {
  const u = await db.tgUser.findUnique({ where: { telegramId } });
  if (u) return u.active ? u : null;
  if (bootstrapOwners().includes(telegramId)) return db.tgUser.create({ data: { telegramId, name, role: 'owner' } });
  return null;
}
