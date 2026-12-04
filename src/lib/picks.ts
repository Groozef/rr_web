// Выбор блюд внутри тарифа (входит в цену, итог не меняет). Чистые функции: их использует и клиент, и сервер.
import type { SetDTO, SetSection } from './types';

export const MAX_NOTES = 600;
export const MAX_CUSTOM = 160;

/** Разделы тарифа, где клиент что-то выбирает. */
export const pickSections = (set?: SetDTO): SetSection[] => (set?.sections ?? []).filter((s) => (s.pick ?? 0) > 0 || s.other);

const clean = (s: unknown, max: number) =>
  typeof s === 'string' ? s.replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/**
 * Оставляем только допустимое: разделы и варианты — из тарифа, количество — не больше pick,
 * «своё блюдо» — текст ограниченной длины только там, где other. Клиенту и localStorage не доверяем.
 */
export function cleanPicks(
  set: SetDTO | undefined,
  input: { picks?: unknown; custom?: unknown; notes?: unknown },
): { picks: Record<string, string[]>; custom: Record<string, string>; notes: string } {
  const picks: Record<string, string[]> = {};
  const custom: Record<string, string> = {};
  const rawPicks = input.picks && typeof input.picks === 'object' ? (input.picks as Record<string, unknown>) : {};
  const rawCustom = input.custom && typeof input.custom === 'object' ? (input.custom as Record<string, unknown>) : {};
  for (const sec of pickSections(set)) {
    const opts = sec.options ?? [];
    const chosen = Array.isArray(rawPicks[sec.title]) ? (rawPicks[sec.title] as unknown[]) : [];
    const ok = [...new Set(chosen)].filter((x): x is string => typeof x === 'string' && opts.includes(x)).slice(0, sec.pick ?? 1);
    if (ok.length) picks[sec.title] = ok;
    if (sec.other || opts.length === 0) {
      const c = clean(rawCustom[sec.title], MAX_CUSTOM);
      if (c) custom[sec.title] = c;
    }
  }
  return { picks, custom, notes: clean(input.notes, MAX_NOTES) };
}

/** Текстовая сводка выбора для WhatsApp, CRM и договора. */
export function picksSummary(set: SetDTO | undefined, p: { picks?: Record<string, string[]>; custom?: Record<string, string>; notes?: string }): string[] {
  const out: string[] = [];
  for (const sec of pickSections(set)) {
    const parts = [...(p.picks?.[sec.title] ?? []), ...(p.custom?.[sec.title] ? [`своё: ${p.custom[sec.title]}`] : [])];
    if (parts.length) out.push(`${sec.title}: ${parts.join(', ')}`);
  }
  if (p.notes) out.push(`Пожелания: ${p.notes}`);
  return out;
}
