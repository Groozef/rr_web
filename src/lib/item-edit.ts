// Допы, блюда и категории из админки: разбор форм и проверка. Чистые функции, чтобы цену не испортила опечатка.
import { IMG_URL } from './image';

export const ADDON_KINDS = ['fixed', 'from', 'request', 'included', 'auto'] as const;
export type AddonKind = (typeof ADDON_KINDS)[number];

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, max) : '');
const intIn = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === 'string' ? (v.trim() === '' ? NaN : Number(v.replace(/\s/g, ''))) : v;
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max ? n : null;
};
const image = (v: unknown): { url: string | null } | { error: string } => {
  const u = text(v, 100);
  if (u && !IMG_URL.test(u)) return { error: 'Фото: загрузите файл через кнопку' };
  return { url: u || null };
};

export type AddonInput = { name: string; price: number; mode: AddonKind; note: string | null; imageUrl: string | null; sort: number };
export function parseAddonInput(b: unknown): { data: AddonInput } | { error: string } {
  if (!b || typeof b !== 'object') return { error: 'Пустой запрос' };
  const x = b as Record<string, unknown>;
  const name = text(x.name, 120);
  if (!name) return { error: 'Укажите название' };
  const price = intIn(x.price, 0, 100_000_000);
  if (price === null) return { error: 'Цена: целое число, например 150000' };
  const mode = x.mode === undefined || x.mode === '' ? 'fixed' : x.mode;
  if (!ADDON_KINDS.includes(mode as AddonKind)) return { error: 'Неизвестный вид услуги' };
  const sort = x.sort === undefined || x.sort === '' ? 0 : intIn(x.sort, 0, 9999);
  if (sort === null) return { error: 'Порядок: целое число от 0 до 9999' };
  const img = image(x.imageUrl);
  if ('error' in img) return img;
  return { data: { name, price, mode: mode as AddonKind, note: text(x.note, 300) || null, imageUrl: img.url, sort } };
}

export type DishInput = { name: string; categoryId: string; pricePerTable: number; note: string; popular: boolean; imageUrl: string | null; active: boolean };
export function parseDishInput(b: unknown): { data: DishInput } | { error: string } {
  if (!b || typeof b !== 'object') return { error: 'Пустой запрос' };
  const x = b as Record<string, unknown>;
  const name = text(x.name, 120);
  if (!name) return { error: 'Укажите название блюда' };
  const categoryId = text(x.categoryId, 60);
  if (!categoryId) return { error: 'Выберите категорию' };
  const price = intIn(x.pricePerTable, 0, 100_000_000);
  if (price === null) return { error: 'Цена за стол: целое число, например 12000' };
  const img = image(x.imageUrl);
  if ('error' in img) return img;
  const flag = (v: unknown) => v === true || v === 'true';
  return { data: { name, categoryId, pricePerTable: price, note: text(x.note, 120) || 'на стол', popular: flag(x.popular), imageUrl: img.url, active: x.active === undefined ? true : flag(x.active) } };
}

export type CategoryInput = { name: string; sort: number };
export function parseCategoryInput(b: unknown): { data: CategoryInput } | { error: string } {
  if (!b || typeof b !== 'object') return { error: 'Пустой запрос' };
  const x = b as Record<string, unknown>;
  const name = text(x.name, 80);
  if (!name) return { error: 'Укажите название категории' };
  const sort = x.sort === undefined || x.sort === '' ? 0 : intIn(x.sort, 0, 9999);
  if (sort === null) return { error: 'Порядок: целое число от 0 до 9999' };
  return { data: { name, sort } };
}
