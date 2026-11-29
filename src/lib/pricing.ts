// Чистая логика расчёта. Используется и в браузере (живой итог), и на сервере (пересчёт при сохранении заявки).
import type { Catalog, Selection } from './types';

export const TABLE_SIZE = 12; // гостей за одним столом
export const MAX_TABLES = Math.ceil(1000 / TABLE_SIZE);
export const MIN_GUESTS = 20;
export const MAX_GUESTS = 1000;
export const BIG_HALL_FROM = 300; // больше этого числа гостей — только Большой зал

export const tablesFor = (guests: number) => Math.ceil(guests / TABLE_SIZE);
export const hallFor = (guests: number) => (guests > BIG_HALL_FROM ? 'big' : 'small');

export const fmt = (n: number) =>
  String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';

export const defaultSelection = (cat: Catalog): Selection => ({
  ev: 'kyz',
  guests: 350,
  date: '',
  set: cat.sets[0]?.id ?? '',
  addons: [],
  dishes: [],
});

export function clampGuests(n: number) {
  if (!Number.isFinite(n)) return 100;
  return Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, Math.round(n)));
}

export type Line = { id: string; kind: 'addon' | 'dish'; label: string; price: number };

export function calc(cat: Catalog, sel: Selection) {
  const set = cat.sets.find((s) => s.id === sel.set) ?? cat.sets[0];
  const tables = tablesFor(sel.guests);
  const base = sel.guests * (set?.pricePerGuest ?? 0);
  const included = new Set(set?.dishIds ?? []);
  const lines: Line[] = [];

  for (const a of cat.addons) {
    if (sel.addons.includes(a.id)) lines.push({ id: a.id, kind: 'addon', label: a.name, price: a.price });
  }
  for (const d of cat.dishes) {
    if (sel.dishes.includes(d.id) && !included.has(d.id)) {
      lines.push({ id: d.id, kind: 'dish', label: d.name, price: d.pricePerTable * tables });
    }
  }
  const extras = lines.reduce((s, l) => s + l.price, 0);
  return { set, tables, base, lines, extras, total: base + extras, hall: hallFor(sel.guests) };
}
