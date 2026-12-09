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

/**
 * Состав тарифа в виде текста: раздел = заголовок, затем строки; разделы разделены пустой строкой.
 *   Холодные закуски
 *   Сёмга с лимоном
 *   Ассорти мясное
 */
export function textToSections(src: string): SetSection[] {
  const out: SetSection[] = [];
  for (const block of src.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    out.push({ title: lines[0].slice(0, 120), lines: lines.slice(1, 60).map((l) => l.slice(0, 200)) });
  }
  return out.slice(0, 30);
}
export const sectionsToText = (s: SetSection[]) => s.map((x) => [x.title, ...x.lines].join('\n')).join('\n\n');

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
  const sections = typeof b.sections === 'string' ? textToSections(b.sections) : current ?? [];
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
