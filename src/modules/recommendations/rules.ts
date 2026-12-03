// Правила рекомендаций v1 (чистая функция, без сети и React).
// Источник весов (scores) — БД: стартовые веса по мероприятиям + тренды заявок, см. server/recommendations.ts.
import type { Catalog, Selection } from '@/lib/types';
import { addonPrice, calc, fmt } from '@/lib/pricing';

export type Scores = Record<string, number>; // ключ "addon:decor" | "dish:fish"
export type Rec = {
  key: string; // уникален для вида+id
  kind: 'set' | 'addon' | 'dish';
  id: string;
  label: string;
  hint: string; // пояснение под названием
  amount: number; // на сколько изменится итог, ₸
};

export const scoreKey = (kind: 'addon' | 'dish', id: string) => `${kind}:${id}`;

/**
 * 1) апселл сета: следующий по цене сет, разница × гостей;
 * 2) допы и блюда по мероприятию (по весам из БД);
 * не предлагаем то, что уже в корзине или входит в сет;
 * из лучших по весу берём пул и сортируем по влиянию на сумму; максимум `max` штук.
 */
export function pickRecommendations(opts: {
  catalog: Catalog;
  sel: Selection;
  scores: Scores;
  max?: number;
  pool?: number;
}): Rec[] {
  const { catalog: cat, sel, scores, max = 3, pool = 6 } = opts;
  const r = calc(cat, sel);
  const included = new Set(r.set?.dishIds ?? []);
  const items: (Rec & { score: number })[] = [];

  for (const a of cat.addons) {
    const score = scores[scoreKey('addon', a.id)] ?? 0;
    if (score > 0 && !sel.addons.includes(a.id)) {
      items.push({ key: `addon:${a.id}`, kind: 'addon', id: a.id, label: a.name, hint: 'услуга', amount: addonPrice(a, r.hall?.id), score });
    }
  }
  for (const d of cat.dishes) {
    const score = scores[scoreKey('dish', d.id)] ?? 0;
    if (score > 0 && !sel.dishes.includes(d.id) && !included.has(d.id)) {
      items.push({ key: `dish:${d.id}`, kind: 'dish', id: d.id, label: d.name, hint: `${fmt(d.pricePerTable)} / стол`, amount: d.pricePerTable * r.tables, score });
    }
  }
  const top = items.sort((a, b) => b.score - a.score).slice(0, pool);

  const upsell: Rec[] = [];
  const next = cat.sets.filter((s) => s.pricePerGuest > (r.set?.pricePerGuest ?? 0)).sort((a, b) => a.pricePerGuest - b.pricePerGuest)[0];
  if (next && r.set) {
    const diff = next.pricePerGuest - r.set.pricePerGuest;
    upsell.push({ key: `set:${next.id}`, kind: 'set', id: next.id, label: `Меню «${next.name}»`, hint: `+${fmt(diff)} на гостя`, amount: diff * sel.guests });
  }

  return [...upsell, ...top]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, max)
    .map((x) => ({ key: x.key, kind: x.kind, id: x.id, label: x.label, hint: x.hint, amount: x.amount }));
}
