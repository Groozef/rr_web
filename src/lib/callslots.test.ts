import { describe, expect, it } from 'vitest';
import { callText, minutesNow, parseCall, todaySlots } from './callslots';

describe('слоты звонка', () => {
  it('днём доступны оставшиеся слоты', () => {
    expect(todaySlots(9 * 60)).toEqual([0, 1, 2, 3]);
    expect(todaySlots(12 * 60)).toEqual([1, 2, 3]);
    expect(todaySlots(17 * 60)).toEqual([2, 3]);
  });
  it('слот не предлагается, если до его конца меньше 20 минут', () => {
    expect(todaySlots(14 * 60 + 15)).toEqual([2, 3]);
    expect(todaySlots(14 * 60 + 5)).toEqual([1, 2, 3]);
  });
  it('поздно вечером на сегодня слотов нет', () => {
    expect(todaySlots(21 * 60 + 30)).toEqual([]);
    expect(todaySlots(23 * 60)).toEqual([]);
  });
  it('время считается по Шымкенту (UTC+5)', () => {
    expect(minutesNow(new Date('2026-12-11T05:30:00Z'))).toBe(10 * 60 + 30);
  });
  it('разбор выбора: лишнее отбрасывается', () => {
    expect(parseCall({ day: 'tomorrow', slot: 2 })).toEqual({ day: 'tomorrow', slot: 2 });
    expect(parseCall({ day: 'later', slot: 2 })).toBeNull();
    expect(parseCall({ day: 'today', slot: 9 })).toBeNull();
    expect(parseCall(null)).toBeNull();
    expect(callText({ day: 'tomorrow', slot: 1 })).toBe('завтра 13:00–14:30');
  });
});

describe('дата звонка', () => {
  it('сегодня и завтра по Шымкенту', async () => {
    const { dayKey, currentSlot } = await import('./callslots');
    const now = new Date('2026-12-11T20:30:00Z'); // 01:30 12 декабря в Шымкенте
    expect(dayKey('today', now)).toBe('2026-12-12');
    expect(dayKey('tomorrow', now)).toBe('2026-12-13');
    expect(currentSlot(12 * 60)).toBe(1);
    expect(currentSlot(22 * 60)).toBeNull();
  });
});
