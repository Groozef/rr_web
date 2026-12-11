// Слоты звонка менеджера. Режим работы 09:00–22:00 каждый день, четыре окна по 1,5 часа.
// Время считаем по Шымкенту (UTC+5), а не по часам клиента: менеджер звонит по местному времени.

export const CALL_SLOTS = [
  { id: 0, from: '10:00', to: '11:30', label: 'Утро' },
  { id: 1, from: '13:00', to: '14:30', label: 'Обед' },
  { id: 2, from: '16:30', to: '18:00', label: 'После обеда' },
  { id: 3, from: '19:30', to: '21:00', label: 'Вечер' },
] as const;

export type CallDay = 'today' | 'tomorrow';
export type CallChoice = { day: CallDay; slot: number };

const TZ = 'Asia/Almaty';
const MIN_LEFT = 20; // слот на сегодня доступен, если до его конца осталось хотя бы столько минут

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Минуты от полуночи по Шымкенту. */
export function minutesNow(d: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return h * 60 + m;
}

/** Слоты, в которые сегодня ещё можно успеть позвонить. */
export function todaySlots(nowMin: number): number[] {
  return CALL_SLOTS.filter((s) => nowMin <= toMin(s.to) - MIN_LEFT).map((s) => s.id);
}

/** Проверка выбора с клиента. Возвращает чистый выбор или null. */
export function parseCall(input: unknown): CallChoice | null {
  if (!input || typeof input !== 'object') return null;
  const { day, slot } = input as { day?: unknown; slot?: unknown };
  if ((day !== 'today' && day !== 'tomorrow') || typeof slot !== 'number' || !CALL_SLOTS.some((s) => s.id === slot)) return null;
  return { day, slot };
}

/** «сегодня 16:30–18:00» для заявки и сообщений менеджеру. */
export function callText(c: CallChoice): string {
  const s = CALL_SLOTS[c.slot];
  return `${c.day === 'today' ? 'сегодня' : 'завтра'} ${s.from}–${s.to}`;
}

/** Дата звонка YYYY-MM-DD по Шымкенту. «Сегодня» и «завтра» считаем от момента заявки. */
export function dayKey(day: CallDay, now: Date = new Date()): string {
  const d = day === 'today' ? now : new Date(now.getTime() + 24 * 3600_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Окно, которое идёт или ближайшее следующее сегодня (для списка «кому звонить сейчас»). */
export function currentSlot(nowMin: number): number | null {
  const s = CALL_SLOTS.find((x) => nowMin <= toMin(x.to));
  return s ? s.id : null;
}
