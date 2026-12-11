// Список «кому звонить»: чистая функция по заявкам. Один источник для страницы админки и для бота.
import { currentSlot, dayKey, minutesNow } from './callslots';

export type CallLead = {
  id: string; name: string; phone: string; guests: number; total: number;
  callSlot: number | null; callDay: string | null; callResult: string | null; event: { name: string };
};

export function buildCallList<T extends CallLead>(leads: T[], now: Date = new Date()) {
  const today = dayKey('today', now);
  const cur = currentSlot(minutesNow(now)); // окно, которое идёт сейчас или ближайшее; null — окна на сегодня закончились
  const isPast = (l: T) => l.callDay! < today || (l.callDay === today && l.callSlot! < (cur ?? 4));
  const scheduled = leads.filter((l) => l.callDay && l.callSlot !== null);
  // недозвоны и «окно прошло, а результат не отмечен»: звонить или отметить
  const missed = scheduled.filter((l) => l.callResult !== 'reached' && (l.callResult === 'missed' || isPast(l)) && isPast(l));
  const missedIds = new Set(missed.map((l) => l.id));
  const upcoming = scheduled.filter((l) => l.callDay! >= today && !missedIds.has(l.id));
  return { today, cur, missed, upcoming };
}
