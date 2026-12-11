// Правки каталога из админки: разбор и проверка. Чистые функции, чтобы цены не испортила опечатка.
export const ADDON_MODES = ['fixed', 'from', 'request', 'included', 'auto'] as const;
export type AddonMode = (typeof ADDON_MODES)[number];

export type CatalogEdit =
  | { kind: 'set'; id: string; data: { name?: string; pricePerGuest?: number; description?: string } }
  | { kind: 'addon'; id: string; data: { name?: string; price?: number; mode?: AddonMode; note?: string | null } }
  | { kind: 'dish'; id: string; data: { name?: string; pricePerTable?: number; active?: boolean } };

const MAX_PRICE = 100_000_000;
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : undefined);
const price = (v: unknown): number | undefined | 'bad' => {
  if (v === undefined) return undefined;
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v.replace(/\s/g, '')) : v;
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX_PRICE ? n : 'bad';
};

/** Возвращает правку или текст ошибки для менеджера. */
export function parseCatalogEdit(body: unknown): CatalogEdit | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Пустой запрос' };
  const b = body as Record<string, unknown>;
  const id = text(b.id, 60);
  const d = (b.data && typeof b.data === 'object' ? b.data : {}) as Record<string, unknown>;
  if (!id) return { error: 'Не указана позиция' };

  const name = d.name === undefined ? undefined : text(d.name, 120);
  if (d.name !== undefined && !name) return { error: 'Название не может быть пустым' };

  if (b.kind === 'set') {
    const p = price(d.pricePerGuest);
    if (p === 'bad') return { error: 'Цена за гостя: целое число от 0 до 100 000 000' };
    const description = d.description === undefined ? undefined : text(d.description, 600);
    return { kind: 'set', id, data: { name, pricePerGuest: p, description } };
  }
  if (b.kind === 'addon') {
    const p = price(d.price);
    if (p === 'bad') return { error: 'Цена: целое число от 0 до 100 000 000' };
    if (d.mode !== undefined && !ADDON_MODES.includes(d.mode as AddonMode)) return { error: 'Неизвестный вид услуги' };
    const note = d.note === undefined ? undefined : text(d.note, 300) || null;
    return { kind: 'addon', id, data: { name, price: p, mode: d.mode as AddonMode | undefined, note } };
  }
  if (b.kind === 'dish') {
    const p = price(d.pricePerTable);
    if (p === 'bad') return { error: 'Цена за стол: целое число от 0 до 100 000 000' };
    const active = d.active === 'true' ? true : d.active === 'false' ? false : d.active;
    if (active !== undefined && typeof active !== 'boolean') return { error: 'Неверное значение «показывать»' };
    return { kind: 'dish', id, data: { name, pricePerTable: p, active } };
  }
  return { error: 'Неизвестный раздел каталога' };
}

/** Убирает неуказанные поля, чтобы Prisma не затирала их. */
export const definedOnly = <T extends Record<string, unknown>>(o: T): Partial<T> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
