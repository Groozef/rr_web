import { db } from './db';
import type { Scores } from '@/modules/recommendations/rules';

const TREND_WINDOW_DAYS = 90;
const TREND_WEIGHT = 3; // насколько «реальные заявки» весят больше, чем стартовый вес

/**
 * Веса позиций для мероприятия: вес из EventPick + TREND_WEIGHT × число заявок этого мероприятия
 * за 90 дней, где позицию выбрали. Без мероприятия (eventId='') — суммарно по всем.
 * Сами правила (исключения, апселл, сортировка) — в modules/recommendations/rules.ts.
 */
export async function getScores(eventId: string): Promise<Scores> {
  const since = new Date(Date.now() - TREND_WINDOW_DAYS * 86400_000);
  const [priors, leads] = await Promise.all([
    db.eventPick.findMany({ where: eventId ? { eventId } : {} }),
    db.lead.findMany({
      where: { ...(eventId ? { eventId } : {}), createdAt: { gte: since } },
      select: { addonIds: true, dishIds: true },
      take: 2000,
    }),
  ]);

  const scores: Scores = {};
  const add = (k: string, v: number) => { scores[k] = (scores[k] ?? 0) + v; };
  for (const p of priors) add(`${p.itemType}:${p.itemId}`, p.weight);
  for (const l of leads) {
    l.addonIds.forEach((id) => add(`addon:${id}`, TREND_WEIGHT));
    l.dishIds.forEach((id) => add(`dish:${id}`, TREND_WEIGHT));
  }
  return scores;
}
