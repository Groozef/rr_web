// Поля сделки amoCRM для заявки с сайта. Чистые функции: вход данные заявки, выход поля сделки.
// Идентификаторы полей и значений берутся из аккаунта amoCRM Royal Rose (не секреты).

export const AMO_FIELD = {
  event: 922805, // Тип мероприятия
  hall: 202721, // Зал
  guests: 922807, // Гостей
  set: 922813, // Сет / меню
  source: 922811, // Источник
  date: 245479, // Дата мероприятия
  dialog: 922885, // Состояние диалога
} as const;

const EVENT: Record<string, number> = {
  'Үйлену той': 1121601, 'Қыз ұзату': 1121603, 'Сүндет той': 1121605, 'Тұсаукесер': 1121607,
  'Юбилей': 1121609, 'Корпоратив': 1121631, 'Выпускной': 1121633,
};
const EVENT_OTHER = 1121641;
const HALL: Record<string, number> = { 'Малый зал': 115645, 'Большой зал': 115649 };
const SOURCE_SITE = 1121617;
const DIALOG_HOT = 1121771;

/** От скольких гостей заявка считается крупной (Большой зал). */
export const LARGE_GUESTS = 250;
export const LARGE_TAG = 'Крупный';

export type DealInput = { event: string; guests: number; hall?: string; set?: string; date?: string | null };
type FieldValue = { field_id: number; values: ({ value: string | number } | { enum_id: number })[] };

/** Телефон без форматирования для поиска контакта: последние 10 цифр, чтобы +7… и 8… нашли друг друга. */
export const phoneKey = (phone: string) => phone.replace(/\D/g, '').slice(-10);

/** Дата «ГГГГ-ММ-ДД» → секунды (полдень UTC, чтобы часовой пояс не сдвигал день). */
export function dateToUnix(d: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], 12);
  return Number.isFinite(t) ? Math.floor(t / 1000) : null;
}

/** Поля сделки и теги для заявки с сайта. */
export function dealFields(l: DealInput): { custom_fields_values: FieldValue[]; tags: { name: string }[] } {
  const f: FieldValue[] = [
    { field_id: AMO_FIELD.event, values: [{ enum_id: EVENT[l.event] ?? EVENT_OTHER }] },
    { field_id: AMO_FIELD.source, values: [{ enum_id: SOURCE_SITE }] },
    { field_id: AMO_FIELD.dialog, values: [{ enum_id: DIALOG_HOT }] }, // заявка с сайта: клиент сам оставил контакт
  ];
  if (l.guests > 0) f.push({ field_id: AMO_FIELD.guests, values: [{ value: l.guests }] });
  const hall = l.hall ? HALL[l.hall] : undefined;
  if (hall) f.push({ field_id: AMO_FIELD.hall, values: [{ enum_id: hall }] });
  if (l.set) f.push({ field_id: AMO_FIELD.set, values: [{ value: l.set }] });
  const ts = l.date ? dateToUnix(l.date) : null;
  if (ts) f.push({ field_id: AMO_FIELD.date, values: [{ value: ts }] });
  return { custom_fields_values: f, tags: l.guests >= LARGE_GUESTS ? [{ name: LARGE_TAG }] : [] };
}
