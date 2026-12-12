// Рекомендации v2: что предложить клиенту, чтобы вырос чек и при этом предложение не раздражало.
// Чистая функция: без сети, базы и React. Формулу и обоснование см. docs/RECOMMENDATIONS.md.
//
//   оценка = P(согласится) × добавка к чеку × соответствие портрету клиента × разнообразие
//   P = (p0 · K + принято) / (K + показано), добавка и поправки в долях, см. ниже.
//
// p0 — стартовая вероятность (из iiko и наших весов), K — «вес стартовых знаний» в показах. Пока показов мало,
// верим стартовым данным; по мере показов формула сама переходит на реальные клики. Менять её руками не нужно.
import type { Catalog, Selection } from './types';
import { addonPrice, calc, fmt } from './pricing';

export type Persona = 'prestige' | 'budget' | 'family' | 'youth' | 'corporate';
export const PERSONAS: { id: Persona; label: string; hint: string }[] = [
  { id: 'prestige', label: 'Статусный', hint: 'важен эффект и уровень, цена вторична' },
  { id: 'budget', label: 'Бережливый', hint: 'считает каждую позицию, нужна понятная выгода' },
  { id: 'family', label: 'Семейный', hint: 'много родни, важны угощение и комфорт гостей' },
  { id: 'youth', label: 'Молодёжный', hint: 'шоу, фото, атмосфера' },
  { id: 'corporate', label: 'Корпоративный', hint: 'порядок, меню и техника, быстрые решения' },
];
export const isPersona = (x: unknown): x is Persona => PERSONAS.some((p) => p.id === x);

export type RecStat = { shown: number; added: number };
export type Category = 'tariff' | 'show' | 'food' | 'service';

export type Rec = {
  key: string; kind: 'set' | 'addon' | 'dish'; id: string;
  label: string; hint: string; amount: number;
  reason: string; // почему именно это (для менеджера)
  score: number;
};

/** Сколько «показов» стоят наши стартовые знания. Больше K — дольше верим стартовым данным. */
export const K = 20;
/** Бонус новым позициям: неизвестное тоже должно получить шанс (убывает с числом показов). */
const EXPLORE = 0.04;
/** Позиция дороже этой доли чека считается «ценовым шоком» и сильно теряет в оценке. */
const SHOCK = 0.3;
/** Разнообразие: каждая следующая позиция той же категории слабее. */
const REPEAT = 0.6;

const CATEGORY: Record<string, Category> = { decor: 'show', photo: 'show', equip: 'show', cake: 'food', lamb: 'food', buffet: 'food' };
export const categoryOf = (kind: Rec['kind'], id: string): Category => (kind === 'set' ? 'tariff' : kind === 'dish' ? 'food' : CATEGORY[id] ?? 'service');

/** Как портрет клиента меняет интерес к категории (1 — без изменений). */
const FIT: Record<Persona, Record<Category, number>> = {
  prestige: { tariff: 1.5, show: 1.5, food: 1.1, service: 1.2 },
  budget: { tariff: 0.5, show: 0.7, food: 1.0, service: 0.9 },
  family: { tariff: 0.9, show: 0.8, food: 1.4, service: 1.0 },
  youth: { tariff: 0.9, show: 1.5, food: 0.9, service: 1.0 },
  corporate: { tariff: 1.0, show: 0.8, food: 1.0, service: 1.3 },
};

/** Вероятность согласия: сглаженная оценка (бета-распределение) от стартовой p0 и реальных показов. */
export function acceptProbability(p0: number, stat?: RecStat): number {
  const shown = stat?.shown ?? 0, added = Math.min(stat?.added ?? 0, shown);
  return (p0 * K + added) / (K + shown);
}

/** Размер гостей → группа: у малых и больших банкетов разный интерес к услугам. */
export const sizeBucket = (guests: number) => (guests < 80 ? 'small' : guests <= 200 ? 'mid' : 'large') as 'small' | 'mid' | 'large';

export function recommend(opts: {
  catalog: Catalog;
  sel: Selection;
  priors: Record<string, number>; // ключ "addon:lamb" → стартовая вероятность 0..1
  stats?: Record<string, RecStat>; // ключ → показы и принятия за последние месяцы
  persona?: Persona | null;
  max?: number;
}): Rec[] {
  const { catalog: cat, sel, priors, stats = {}, persona = null, max = 3 } = opts;
  const r = calc(cat, sel);
  const included = new Set(r.set?.dishIds ?? []);
  const fit = (c: Category) => (persona ? FIT[persona][c] : 1);
  const items: Rec[] = [];

  const push = (key: string, kind: Rec['kind'], id: string, label: string, hint: string, amount: number, p0: number) => {
    if (amount <= 0) return;
    const st = stats[key];
    const p = acceptProbability(Math.min(0.95, Math.max(0.01, p0)), st);
    const category = categoryOf(kind, id);
    const shock = amount > r.total * SHOCK ? 0.5 : 1;
    const explore = 1 + EXPLORE / Math.sqrt(1 + (st?.shown ?? 0));
    const score = p * amount * fit(category) * shock * explore;
    const pct = Math.round(p * 100);
    const reason = st && st.shown >= 10 ? `соглашаются ${Math.round((st.added / st.shown) * 100)}% из ${st.shown} показов` : `обычно берут около ${pct}% клиентов`;
    items.push({ key, kind, id, label, hint, amount, reason, score });
  };

  for (const a of cat.addons) {
    const mode = a.mode ?? 'fixed';
    if (mode === 'included' || mode === 'auto' || sel.addons.includes(a.id)) continue;
    const p0 = priors[`addon:${a.id}`];
    if (p0 === undefined) continue;
    push(`addon:${a.id}`, 'addon', a.id, a.name, mode === 'fixed' ? 'услуга' : 'цена по договорённости', mode === 'fixed' ? addonPrice(a, r.hall?.id) : a.price, p0);
  }
  for (const d of cat.dishes) {
    if (sel.dishes.includes(d.id) || included.has(d.id)) continue;
    const p0 = priors[`dish:${d.id}`];
    if (p0 === undefined) continue;
    push(`dish:${d.id}`, 'dish', d.id, d.name, `${fmt(d.pricePerTable)} / стол`, d.pricePerTable * r.tables, p0);
  }
  const next = cat.sets.filter((s) => s.pricePerGuest > (r.set?.pricePerGuest ?? 0)).sort((a, b) => a.pricePerGuest - b.pricePerGuest)[0];
  if (next && r.set) {
    const diff = next.pricePerGuest - r.set.pricePerGuest;
    const jump = diff / r.set.pricePerGuest; // чем больше скачок цены, тем реже соглашаются
    push(`set:${next.id}`, 'set', next.id, `Меню «${next.name}»`, `+${fmt(diff)} на гостя`, diff * sel.guests, priors[`set:${next.id}`] ?? Math.max(0.05, 0.3 - jump));
  }

  // разнообразие: жадно берём лучшего, остальным той же категории ослабляем оценку
  const out: Rec[] = [];
  const used: Record<string, number> = {};
  const pool = [...items];
  while (out.length < max && pool.length) {
    pool.sort((a, b) => adj(b) - adj(a));
    const best = pool.shift()!;
    out.push(best);
    const c = categoryOf(best.kind, best.id);
    used[c] = (used[c] ?? 0) + 1;
  }
  function adj(x: Rec) { return x.score * REPEAT ** (used[categoryOf(x.kind, x.id)] ?? 0); }
  return out;
}
