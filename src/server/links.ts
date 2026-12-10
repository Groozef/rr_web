// Одноразовые ссылки на 1 час (выбор клиента, договор).
// - В базе только хэш токена: утечка базы не раскрывает рабочие ссылки.
// - Токен в адресе нельзя «просто открыть»: сначала страница с кнопкой «Открыть» (боты-предпросмотры мессенджеров кнопку не нажимают).
// - Первый, кто нажал, «забирает» ссылку: ему ставится cookie, дальше он видит содержимое, а любой другой по той же ссылке уже нет.
// - Ссылка живёт CONFIG.linkTtlMinutes от создания.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { db } from './db';
import { sha } from './antispam';
import { CONFIG } from '@/lib/config';

const tokenHash = (t: string) => sha('link|' + t);
const claimHash = (secret: string) => sha('claim|' + secret);
export const claimCookieName = (id: string) => 'rr_c_' + id.slice(-12);

export type LinkKind = 'cart' | 'contract' | 'form' | 'admin';

export async function createLink(opts: { kind: LinkKind; payload?: unknown; contractId?: string; ttlMinutes?: number }) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + (opts.ttlMinutes ?? CONFIG.linkTtlMinutes) * 60_000);
  const link = await db.shareLink.create({
    data: { kind: opts.kind, tokenHash: tokenHash(token), payload: (opts.payload ?? undefined) as never, contractId: opts.contractId, expiresAt },
  });
  return { token, id: link.id, expiresAt };
}

export type LinkState = 'ok' | 'expired' | 'used' | 'invalid';

/** Состояние и вид ссылки БЕЗ «сжигания» (для текста на странице «Открыть»). */
export async function peekLinkInfo(token: string): Promise<{ state: LinkState; kind?: string }> {
  const state = await peekLink(token);
  if (state === 'invalid') return { state };
  const l = await db.shareLink.findUnique({ where: { tokenHash: tokenHash(token) }, select: { kind: true } });
  return { state, kind: l?.kind };
}

/** Состояние ссылки БЕЗ «сжигания»: для страницы с кнопкой «Открыть». */
export async function peekLink(token: string): Promise<LinkState> {
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return 'invalid';
  const l = await db.shareLink.findUnique({ where: { tokenHash: tokenHash(token) } });
  if (!l) return 'invalid';
  if (l.expiresAt.getTime() < Date.now()) return 'expired';
  if (l.claimHash) return 'used';
  return 'ok';
}

/** «Забрать» ссылку. Атомарно: только один запрос может поставить claimHash. */
export async function claimLink(token: string): Promise<{ ok: true; id: string; secret: string; expiresAt: Date } | { ok: false; reason: Exclude<LinkState, 'ok'> }> {
  const state = await peekLink(token);
  if (state !== 'ok') return { ok: false, reason: state };
  const l = await db.shareLink.findUnique({ where: { tokenHash: tokenHash(token) } });
  if (!l) return { ok: false, reason: 'invalid' };
  const secret = randomBytes(24).toString('base64url');
  const res = await db.shareLink.updateMany({ where: { id: l.id, claimHash: null }, data: { claimedAt: new Date(), claimHash: claimHash(secret) } });
  if (res.count !== 1) return { ok: false, reason: 'used' };
  return { ok: true, id: l.id, secret, expiresAt: l.expiresAt };
}

/** Доступ к просмотру: ссылка забрана ЭТИМ браузером (cookie совпадает с хэшем) и не истекла. */
export async function authorizeView(id: string) {
  const link = await db.shareLink.findUnique({ where: { id } });
  if (!link || !link.claimHash) return { error: 'denied' as const };
  if (link.expiresAt.getTime() < Date.now()) return { error: 'expired' as const };
  const value = (await cookies()).get(claimCookieName(id))?.value;
  if (!value) return { error: 'denied' as const };
  const a = Buffer.from(claimHash(value)), b = Buffer.from(link.claimHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { error: 'denied' as const };
  return { link };
}
