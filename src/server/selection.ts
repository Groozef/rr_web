// Приведение выбора клиента к допустимому виду (общее для заявки с сайта, анкеты по ссылке и анкеты менеджера).
// Клиенту не доверяем: берём только существующие позиции каталога, остальное отбрасываем.
import { calc, clampGuests } from '@/lib/pricing';
import { cleanPicks } from '@/lib/picks';
import type { Catalog, Selection } from '@/lib/types';

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

export class SelectionError extends Error {}

/** Проверенный выбор + пересчёт. Бросает SelectionError с понятным текстом, если выбор неполный. */
export function buildSelection(cat: Catalog, input: unknown): { sel: Selection; evNote: string; result: ReturnType<typeof calc> } {
  const s = (input && typeof input === 'object' ? input : {}) as Partial<Selection>;
  if (!s.ev) throw new SelectionError('Выберите мероприятие');
  if (!cat.events.some((e) => e.id === s.ev)) throw new SelectionError('Неизвестное мероприятие');
  if (!cat.sets.some((x) => x.id === s.set)) throw new SelectionError('Неизвестное меню');
  const sel: Selection = {
    ev: s.ev,
    set: s.set!,
    guests: clampGuests(Number(s.guests)),
    hall: cat.halls.some((h) => h.id === s.hall && h.capacity) ? s.hall : undefined,
    addons: (Array.isArray(s.addons) ? s.addons : []).filter((id) => cat.addons.some((a) => a.id === id && a.mode !== 'auto' && a.mode !== 'included')),
    dishes: (Array.isArray(s.dishes) ? s.dishes : []).filter((id) => cat.dishes.some((d) => d.id === id)),
  };
  Object.assign(sel, cleanPicks(cat.sets.find((x) => x.id === sel.set), s));
  const evNote = sel.ev === 'other' ? clean(s.evNote, 120) : '';
  return { sel, evNote, result: calc(cat, sel) };
}
