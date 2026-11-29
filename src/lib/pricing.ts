// Чистая логика расчёта. Используется и в браузере (живой итог), и на сервере (пересчёт при сохранении заявки).
import type { Catalog, HallDTO, Selection } from './types';

export const TABLE_SIZE = 12; // гостей за одним столом
export const MAX_TABLES = Math.ceil(1000 / TABLE_SIZE);
export const MIN_GUESTS = 20;
export const MAX_GUESTS = 1000;

export const tablesFor = (guests: number) => Math.ceil(guests / TABLE_SIZE);
/**
 * Зал под число гостей: первый по порядку (sort в БД) зал, где хватает мест.
 * Залы без capacity (Resto Bar) в подборе не участвуют. Если гостей больше любого зала —
 * возвращаем самый большой, а `fits=false` подсказывает показать «менеджер подберёт вариант».
 */
export function hallFor(halls: HallDTO[], guests: number) {
  const bookable = halls.filter((h) => h.capacity);
  const hall = bookable.find((h) => guests <= h.capacity!) ?? bookable.reduce<HallDTO | undefined>((a, h) => (!a || h.capacity! > a.capacity! ? h : a), undefined);
  return { hall, fits: !!hall && guests <= hall.capacity! };
}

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
  return { set, tables, base, lines, extras, total: base + extras, ...hallFor(cat.halls, sel.guests) };
}
