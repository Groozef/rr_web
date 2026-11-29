import type { Availability, HallDTO } from './types';

export type DateState = 'free' | 'hold' | 'booked';

/** Залы, куда помещаются гости (Resto Bar без capacity в подборе не участвует). */
export const suitableHalls = (halls: HallDTO[], guests: number) =>
  halls.filter((h) => h.capacity && h.capacity >= guests);

/**
 * Состояние даты для числа гостей:
 * free — есть свободный подходящий зал; hold — свободных нет, но дату придерживают;
 * booked — все подходящие залы заняты. Нет данных о дате = свободно (по нашим данным).
 */
export function dateState(av: Availability, date: string, halls: HallDTO[], guests: number): DateState {
  const suit = suitableHalls(halls, guests);
  if (!suit.length) return 'free';
  const day = av[date] ?? {};
  const free = suit.filter((h) => !day[h.id]);
  if (free.length) return 'free';
  return suit.some((h) => day[h.id] === 'hold') ? 'hold' : 'booked';
}

export const freeHalls = (av: Availability, date: string, halls: HallDTO[], guests: number) =>
  suitableHalls(halls, guests).filter((h) => !(av[date] ?? {})[h.id]);
