import { db } from './db';
import type { Availability } from '@/lib/types';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isDate = (s: string) => DATE_RE.test(s) && !Number.isNaN(Date.parse(s));

/**
 * Занятость за период. Сейчас читает таблицу Booking (демо-данные из seed).
 * Когда подключим Google Таблицу / AmoCRM, синхронизация будет писать в ту же таблицу,
 * а этот интерфейс и UI останутся прежними.
 */
export async function getAvailability(from: string, to: string): Promise<Availability> {
  const rows = await db.booking.findMany({
    where: { date: { gte: new Date(from), lte: new Date(to) } },
    select: { date: true, hallId: true, status: true },
  });
  const out: Availability = {};
  for (const r of rows) {
    const key = r.date.toISOString().slice(0, 10);
    (out[key] ??= {})[r.hallId] = r.status === 'hold' ? 'hold' : 'booked';
  }
  return out;
}
