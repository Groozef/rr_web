import type { Catalog, Selection } from '@/lib/types';
import { clampGuests } from '@/lib/pricing';

/** Ключи URL, относящиеся к корзине. a/d — старые имена параметров, читаем для совместимости. */
export const CART_KEYS = ['event', 'guests', 'set', 'dish', 'add', 'date', 'hall', 'a', 'd'];

const enc = (v: string) => encodeURIComponent(v).replace(/%2C/g, ','); // запятые оставляем читаемыми

/** Корзина → строка запроса: event=kyz&guests=350&set=s27&dish=fish,lamb&add=decor */
export function toQuery(sel: Selection): string {
  const parts: string[] = [];
  if (sel.ev) parts.push(`event=${enc(sel.ev)}`);
  parts.push(`guests=${sel.guests}`);
  if (sel.set) parts.push(`set=${enc(sel.set)}`);
  if (sel.dishes.length) parts.push(`dish=${sel.dishes.map(enc).join(',')}`);
  if (sel.addons.length) parts.push(`add=${sel.addons.map(enc).join(',')}`);
  if (sel.date) parts.push(`date=${enc(sel.date)}`);
  if (sel.hall) parts.push(`hall=${enc(sel.hall)}`);
  return parts.join('&');
}

export const hasCartParams = (p: URLSearchParams) => CART_KEYS.some((k) => p.has(k));

const list = (v: string | null) => (v ?? '').split(',').map((x) => x.trim()).filter(Boolean);

/** Строка запроса → частичная корзина (до проверки по каталогу). */
export function fromParams(p: URLSearchParams): Partial<Selection> {
  const out: Partial<Selection> = {};
  if (p.has('event')) out.ev = p.get('event')!;
  if (p.has('set')) out.set = p.get('set')!;
  if (p.has('guests')) out.guests = Number(p.get('guests'));
  if (p.has('date')) out.date = p.get('date')!;
  if (p.has('hall')) out.hall = p.get('hall')!;
  if (p.has('dish') || p.has('d')) out.dishes = list(p.get('dish') ?? p.get('d'));
  if (p.has('add') || p.has('a')) out.addons = list(p.get('add') ?? p.get('a'));
  return out;
}

/** Оставляем только то, что есть в каталоге (из URL и localStorage может прийти что угодно). */
export function sanitize(p: Partial<Selection>, cat: Catalog): Partial<Selection> {
  const out: Partial<Selection> = {};
  if (typeof p.ev === 'string' && (p.ev === '' || cat.events.some((e) => e.id === p.ev))) out.ev = p.ev;
  if (p.set && cat.sets.some((s) => s.id === p.set)) out.set = p.set;
  if (typeof p.guests === 'number' && Number.isFinite(p.guests)) out.guests = clampGuests(p.guests);
  if (typeof p.date === 'string' && (p.date === '' || /^\d{4}-\d{2}-\d{2}$/.test(p.date))) out.date = p.date;
  if (typeof p.hall === 'string') out.hall = cat.halls.some((h) => h.id === p.hall && h.capacity) ? p.hall : undefined;
  if (Array.isArray(p.addons)) out.addons = [...new Set(p.addons)].filter((id) => cat.addons.some((a) => a.id === id));
  if (Array.isArray(p.dishes)) out.dishes = [...new Set(p.dishes)].filter((id) => cat.dishes.some((d) => d.id === id));
  return out;
}
