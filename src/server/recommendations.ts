import { db } from './db';
import { BASE_PRIORS, priorFor } from '@/lib/recpriors';
import { K, type RecStat } from '@/lib/recommend';
import type { Scores } from '@/modules/recommendations/rules';

const WINDOW_DAYS = 90;
const NEW_ITEM_PRIOR = 0.1; // стартовая вероятность позиции, о которой пока ничего не известно
const TREND_WEIGHT = 3; // для старого интерфейса весов (scores)

export type RecData = { scores: Scores; priors: Record<string, number>; stats: Record<string, RecStat> };

/**
 * Всё, что нужно клиенту для рекомендаций по виду мероприятия:
 *  priors — стартовая вероятность каждой позиции: наши знания (iiko, традиции) + доля заявок, где позицию выбрали
 *           (смешиваются так же, как показы и клики, с весом K);
 *  stats  — показы и клики по позициям за 90 дней (журнал событий);
 *  scores — прежние веса, оставлены для совместимости.
 * Формулу считает lib/recommend.ts на клиенте, поэтому ответ мгновенно реагирует на корзину.
 */
export async function getRecData(eventId: string): Promise<RecData> {
  const since = new Date(Date.now() - WINDOW_DAYS * 86400_000);
  const [picks, leads, logs, addons] = await Promise.all([
    db.eventPick.findMany({ where: eventId ? { eventId } : {} }),
    db.lead.findMany({ where: { ...(eventId ? { eventId } : {}), createdAt: { gte: since } }, select: { addonIds: true, dishIds: true }, take: 2000 }),
    db.eventLog.findMany({ where: { createdAt: { gte: since }, type: { in: ['rec_shown', 'rec_click'] }, ...(eventId ? { eventId } : {}) }, select: { type: true, payload: true }, take: 20000 }),
    db.addon.findMany({ where: { active: true }, select: { id: true, mode: true } }),
  ]);

  const scores: Scores = {};
  const add = (k: string, v: number) => { scores[k] = (scores[k] ?? 0) + v; };
  for (const p of picks) add(`${p.itemType}:${p.itemId}`, p.weight);
  const chosen: Record<string, number> = {};
  for (const l of leads) {
    for (const id of l.addonIds) { add(`addon:${id}`, TREND_WEIGHT); chosen[`addon:${id}`] = (chosen[`addon:${id}`] ?? 0) + 1; }
    for (const id of l.dishIds) { add(`dish:${id}`, TREND_WEIGHT); chosen[`dish:${id}`] = (chosen[`dish:${id}`] ?? 0) + 1; }
  }

  const stats: Record<string, RecStat> = {};
  for (const e of logs) {
    const key = (e.payload as { key?: unknown } | null)?.key;
    if (typeof key !== 'string') continue;
    const s = (stats[key] ??= { shown: 0, added: 0 });
    if (e.type === 'rec_shown') s.shown++; else s.added++;
  }

  const n = leads.length;
  const priors: Record<string, number> = {};
  // новая услуга, добавленная в админке, сразу участвует в рекомендациях со скромной стартовой вероятностью и дальше учится на кликах
  const catalogKeys = addons.filter((a) => a.mode !== 'included' && a.mode !== 'auto').map((a) => `addon:${a.id}`);
  for (const key of new Set([...Object.keys(BASE_PRIORS), ...catalogKeys, ...Object.keys(chosen)])) {
    const base = priorFor(eventId, key) ?? (picks.some((p) => `${p.itemType}:${p.itemId}` === key) ? 0.05 + 0.04 * (scores[key] ?? 0) / TREND_WEIGHT : NEW_ITEM_PRIOR);
    priors[key] = Math.min(0.9, (base * K + (chosen[key] ?? 0)) / (K + n)); // доля заявок с позицией уточняет стартовую оценку
  }
  return { scores, priors, stats };
}

/** Старый интерфейс: только веса. */
export async function getScores(eventId: string): Promise<Scores> {
  return (await getRecData(eventId)).scores;
}
