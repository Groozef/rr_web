// Разбор веб-хука amoCRM (form-urlencoded): leads[status][0][id]=123&leads[status][0][status_id]=456 ...
export type StageEvent = { leadId: string; statusId: string };

export function parseStageEvents(params: URLSearchParams): StageEvent[] {
  const byIndex = new Map<string, Partial<StageEvent>>();
  for (const [k, v] of params.entries()) {
    const m = /^leads\[(status|update|add)\]\[(\d+)\]\[(id|status_id)\]$/.exec(k);
    if (!m) continue;
    const key = `${m[1]}${m[2]}`;
    const cur = byIndex.get(key) ?? {};
    if (m[3] === 'id') cur.leadId = v; else cur.statusId = v;
    byIndex.set(key, cur);
  }
  return [...byIndex.values()].filter((e): e is StageEvent => /^\d+$/.test(e.leadId ?? '') && /^\d+$/.test(e.statusId ?? ''));
}

/** Название этапа: из AMO_STAGES = {"142":"Успешно реализовано"}, иначе номер этапа. */
export function stageLabel(statusId: string, raw = process.env.AMO_STAGES): string {
  try { return (JSON.parse(raw ?? '{}') as Record<string, string>)[statusId] ?? `этап ${statusId}`; } catch { return `этап ${statusId}`; }
}
