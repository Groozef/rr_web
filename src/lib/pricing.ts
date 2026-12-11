// Чистая логика расчёта. Используется и в браузере (живой итог), и на сервере (пересчёт при сохранении заявки).
import type { Catalog, HallDTO, Selection } from './types';
import { CONFIG } from './config';

export const TABLE_SIZE = 12; // гостей за одним столом
export const MIN_GUESTS = 100; // от этого числа гостей работает самый маленький зал (малый зал от 100)
export const MAX_GUESTS = CONFIG.maxGuests;
export const MAX_TABLES = Math.ceil(MAX_GUESTS / TABLE_SIZE);

export const tablesFor = (guests: number) => Math.ceil(guests / TABLE_SIZE);
/**
 * Зал под число гостей: первый по порядку (sort в БД) зал, где хватает мест.
 * Залы без capacity (Resto Bar) в подборе не участвуют. Если гостей больше любого зала —
 * возвращаем самый большой, а `fits=false` подсказывает показать «менеджер подберёт вариант».
 */
export function hallFor(halls: HallDTO[], guests: number, prefer?: string) {
  const bookable = halls.filter((h) => h.capacity);
  const suitable = bookable.filter((h) => guests <= h.capacity!);
  const auto = suitable[0] ?? bookable.reduce<HallDTO | undefined>((a, h) => (!a || h.capacity! > a.capacity! ? h : a), undefined);
  // ручной выбор действует, только пока зал вмещает гостей
  const chosen = prefer ? suitable.find((h) => h.id === prefer) : undefined;
  const hall = chosen ?? auto;
  return { hall, fits: !!hall && guests <= hall.capacity!, isAuto: !chosen, autoHall: auto, suitable };
}

/** Диапазон гостей зала из подписи БД («100–228 гостей»): от и до. Если подпись иная, от не известен. */
export function hallRange(h: HallDTO): { min: number | null; max: number } {
  const m = /^(\d+)\s*[–-]\s*(\d+)/.exec(h.note ?? '');
  return m ? { min: Number(m[1]), max: Number(m[2]) } : { min: null, max: h.capacity ?? 0 };
}

/** Короткая сумма для плашек: «7,7 млн ₸», «450 тыс ₸». */
export function fmtShort(n: number, lang: string = 'ru') {
  const en = lang === 'en';
  if (n >= 1_000_000) { const v = (n / 1_000_000).toFixed(1); return en ? `${v.replace(/\.0$/, '')}M ₸` : `${v.replace('.', ',').replace(',0', '')} млн ₸`; }
  if (n >= 1000) return en ? `${Math.round(n / 1000)}k ₸` : `${Math.round(n / 1000)} тыс ₸`;
  return `${n} ₸`;
}

export const fmt = (n: number) =>
  String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';

export const defaultSelection = (cat: Catalog): Selection => ({
  ev: '', // мероприятие пользователь выбирает сам
  guests: 350,
  set: cat.sets[0]?.id ?? '',
  addons: [],
  dishes: [],
});

export function clampGuests(n: number) {
  if (!Number.isFinite(n)) return 100;
  return Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, Math.round(n)));
}

/** Цена допа: если она зависит от зала (оборудование в большом и малом зале), берём цену зала. */
export const addonPrice = (a: { price: number; hallPrices?: Record<string, number> }, hallId?: string) =>
  (hallId && a.hallPrices?.[hallId]) || a.price;

/** fixed — позиция включена всегда и снять её нельзя; request — цену назовёт менеджер (в сумму не входит). */
export type Line = { id: string; kind: 'addon' | 'dish'; label: string; price: number; fixed?: boolean; request?: boolean; from?: number };

export function calc(cat: Catalog, sel: Selection) {
  const set = cat.sets.find((s) => s.id === sel.set) ?? cat.sets[0];
  const tables = tablesFor(sel.guests);
  const base = sel.guests * (set?.pricePerGuest ?? 0);
  const included = new Set(set?.dishIds ?? []);
  const lines: Line[] = [];
  const h = hallFor(cat.halls, sel.guests, sel.hall);

  for (const a of cat.addons) {
    const mode = a.mode ?? 'fixed';
    if (mode === 'included' || mode === 'auto') lines.push({ id: a.id, kind: 'addon', label: a.name, price: addonPrice(a, h.hall?.id), fixed: true });
    else if (sel.addons.includes(a.id)) {
      if (mode === 'fixed') lines.push({ id: a.id, kind: 'addon', label: a.name, price: addonPrice(a, h.hall?.id) });
      else lines.push({ id: a.id, kind: 'addon', label: a.name, price: 0, request: true, ...(mode === 'from' ? { from: a.price } : {}) });
    }
  }
  for (const d of cat.dishes) {
    if (sel.dishes.includes(d.id) && !included.has(d.id)) {
      lines.push({ id: d.id, kind: 'dish', label: d.name, price: d.pricePerTable * tables });
    }
  }
  const extras = lines.reduce((s, l) => s + l.price, 0);
  return { set, tables, base, lines, extras, total: base + extras, ...h };
}

/** Что писать справа от позиции: сумма, «Включено» или «от N · индивидуально» для услуг без точной цены. */
export const lineValue = (l: Line, tr: (s: string) => string = (s) => s) =>
  l.request ? (l.from ? `${tr('от')} ${fmt(l.from)} · ${tr('индивидуально')}` : tr('по запросу')) : fmt(l.price);

/** Есть ли в расчёте услуги без точной цены (они в итог не входят). */
export const hasUnpriced = (lines: Line[]) => lines.some((l) => l.request);
