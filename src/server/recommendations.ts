import { db } from './db';
import { getCatalog } from './catalog';
import type { Recommendation } from '@/lib/types';
import { tablesFor } from '@/lib/pricing';

const TREND_WINDOW_DAYS = 90;
const TREND_WEIGHT = 3; // насколько «реальные заявки» весят больше, чем стартовый prior

/**
 * Рекомендации к мероприятию.
 * скор = prior (EventPick) + TREND_WEIGHT * (сколько заявок этого мероприятия за 90 дней выбрали позицию)
 * Это место, куда позже можно подставить более умный алгоритм (совстречаемость, сезонность, бюджет),
 * не меняя API: сигнатура остаётся прежней.
 */
export async function recommend(opts: {
  eventId: string;
  setId: string;
  guests: number;
  exclude: string[]; // уже выбранные id
  limit?: number;
}): Promise<Recommendation[]> {
  const since = new Date(Date.now() - TREND_WINDOW_DAYS * 86400_000);
  const [cat, priors, leads] = await Promise.all([
    getCatalog(),
    db.eventPick.findMany({ where: { eventId: opts.eventId } }),
    db.lead.findMany({
      where: { eventId: opts.eventId, createdAt: { gte: since } },
      select: { addonIds: true, dishIds: true },
      take: 2000,
    }),
  ]);

  const score = new Map<string, number>();
  const key = (t: string, id: string) => `${t}:${id}`;
  for (const p of priors) score.set(key(p.itemType, p.itemId), p.weight);
  for (const l of leads) {
    for (const id of l.addonIds) score.set(key('addon', id), (score.get(key('addon', id)) ?? 0) + TREND_WEIGHT);
    for (const id of l.dishIds) score.set(key('dish', id), (score.get(key('dish', id)) ?? 0) + TREND_WEIGHT);
  }

  const set = cat.sets.find((s) => s.id === opts.setId);
  const included = new Set(set?.dishIds ?? []);
  const tables = tablesFor(opts.guests);
  const out: (Recommendation & { score: number })[] = [];

  for (const a of cat.addons) {
    const s = score.get(key('addon', a.id));
    if (s && !opts.exclude.includes(a.id)) {
      out.push({ type: 'addon', id: a.id, label: a.name, price: a.price, unit: 'event', score: s });
    }
  }
  for (const d of cat.dishes) {
    const s = score.get(key('dish', d.id));
    if (s && !opts.exclude.includes(d.id) && !included.has(d.id)) {
      out.push({ type: 'dish', id: d.id, label: d.name, price: d.pricePerTable * tables, unit: 'table', score: s });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, opts.limit ?? 3).map(({ score: _s, ...r }) => r);
}
