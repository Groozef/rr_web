// Тарифы из админки: разбор формы и состав тарифа в виде обычного текста.
import { IMG_URL } from './image';
import type { SetSection } from './types';

export type SetInput = {
  name: string;
  pricePerGuest: number;
  description: string;
  badge: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  sort: number;
  details: SetSection[];
};

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, max) : '');

/** Строки из текстового поля: по одной на строку, пустые убираются. */
export const textToLines = (src: string, max = 200): string[] =>
  src.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, max).map((l) => l.slice(0, 200));

/**
 * Разделы тарифа из админки: заголовок, что входит, сколько блюд выбирает клиент (pick),
 * варианты на выбор (options) и «можно своё блюдо» (other). Лишнее отбрасываем, остальное не теряем.
 */
export function cleanSections(raw: unknown): SetSection[] | 'bad' {
  if (!Array.isArray(raw) || raw.length > 30) return 'bad';
  const out: SetSection[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') return 'bad';
    const x = r as Record<string, unknown>;
    const title = text(x.title, 120);
    if (!title) continue; // раздел без заголовка пропускаем
    const lines = Array.isArray(x.lines) ? x.lines.map((l) => text(l, 200)).filter(Boolean).slice(0, 60) : [];
    const sec: SetSection = { title, lines };
    const pick = Number(x.pick);
    if (Number.isInteger(pick) && pick > 0 && pick <= 20) sec.pick = pick;
    const options = Array.isArray(x.options) ? x.options.map((l) => text(l, 200)).filter(Boolean).slice(0, 200) : [];
    if (options.length) sec.options = options;
    if (x.other === true) sec.other = true;
    out.push(sec);
  }
  return out;
}

/** Разбор формы тарифа. Возвращает проверенные данные или текст ошибки для менеджера. */
export function parseSetInput(body: unknown, current?: SetSection[]): { data: SetInput } | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Пустой запрос' };
  const b = body as Record<string, unknown>;
  const name = text(b.name, 80);
  if (!name) return { error: 'Укажите название тарифа' };
  const priceRaw = typeof b.pricePerGuest === 'string' ? Number(b.pricePerGuest.replace(/\s/g, '')) : b.pricePerGuest;
  if (typeof priceRaw !== 'number' || !Number.isInteger(priceRaw) || priceRaw < 0 || priceRaw > 10_000_000) return { error: 'Цена за гостя: целое число, например 17500' };
  const imageUrl = text(b.imageUrl, 100);
  if (imageUrl && !IMG_URL.test(imageUrl)) return { error: 'Фото: загрузите файл через кнопку' };
  const sortRaw = b.sort === undefined || b.sort === '' ? 0 : Number(b.sort);
  if (!Number.isInteger(sortRaw) || sortRaw < 0 || sortRaw > 9999) return { error: 'Порядок: целое число от 0 до 9999' };
  let sections = current ?? [];
  if (b.sections !== undefined) {
    const c = cleanSections(b.sections);
    if (c === 'bad') return { error: 'Состав тарифа заполнен неверно' };
    sections = c;
  }
  // Кнопка не должна быть пустой подписью из пробелов: пусто = стандартный текст
  return {
    data: {
      name,
      pricePerGuest: priceRaw,
      description: text(b.description, 600),
      badge: text(b.badge, 24) || null,
      imageUrl: imageUrl || null,
      ctaLabel: text(b.ctaLabel, 40) || null,
      sort: sortRaw,
      details: sections,
    },
  };
}

// ── Раздел в виде полей формы (списки блюд — текст по строке) и обратно ─────
export type SecForm = { title: string; lines: string; pick: string; options: string; other: boolean };

export const secToForm = (s: SetSection): SecForm => ({
  title: s.title, lines: s.lines.join('\n'), pick: s.pick ? String(s.pick) : '', options: (s.options ?? []).join('\n'), other: !!s.other,
});

export const secFromForm = (s: SecForm): SetSection => {
  const lines = textToLines(s.lines);
  const options = textToLines(s.options);
  return {
    title: s.title, lines,
    ...(Number(s.pick) > 0 ? { pick: Number(s.pick) } : {}),
    ...(options.length ? { options } : {}),
    ...(s.other ? { other: true } : {}),
  };
};
