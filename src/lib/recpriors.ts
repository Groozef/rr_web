// Стартовые вероятности «клиент согласится» для рекомендаций. Это «знания до первого показа»:
// формула (lib/recommend.ts) сама смешивает их с реальными заявками и кликами и со временем доверяет им всё меньше.
//
// Откуда цифры: выгрузка продаж банкетов iiko за 2026 год (96 банкетов). Доля банкетов, где позиция реально была заказана:
//   аппаратура, LED и светомузыка 62% (на сайте теперь входит в тариф), десерты и кондитерка 59–60%, фрукты 58%,
//   фуршет 22%, дополнительные блюда кухни рестобара 17–28% по позициям, 42% банкетов добавляют хотя бы одну.
// Для услуг, которых нет в iiko (барашек, фото, декор), значения экспертные; они будут вытеснены реальными кликами.
export const BASE_PRIORS: Record<string, number> = {
  'addon:decor': 0.35,
  'addon:cake': 0.3,
  'addon:photo': 0.28,
  'addon:buffet': 0.22,
  'addon:lamb': 0.15,
};

/** Во сколько раз вид мероприятия меняет интерес к позиции (традиции и поводы). */
export const EVENT_BOOST: Record<string, Record<string, number>> = {
  uilenu: { 'addon:decor': 1.3, 'addon:photo': 1.2, 'addon:cake': 1.2 },
  kyz: { 'addon:decor': 1.4, 'addon:photo': 1.3, 'addon:lamb': 1.1 },
  sundet: { 'addon:lamb': 1.8, 'addon:cake': 1.1 },
  tusau: { 'addon:cake': 1.4, 'addon:decor': 1.2 },
  jub: { 'addon:cake': 1.3, 'addon:photo': 1.2 },
  grad: { 'addon:photo': 1.5, 'addon:decor': 1.3 },
  bday: { 'addon:cake': 1.5, 'addon:decor': 1.2 },
};

/** Стартовая вероятность позиции для вида мероприятия (без привязки к реальным данным). */
export function priorFor(eventId: string, key: string): number | undefined {
  const base = BASE_PRIORS[key];
  if (base === undefined) return undefined;
  return Math.min(0.9, base * (EVENT_BOOST[eventId]?.[key] ?? 1));
}
