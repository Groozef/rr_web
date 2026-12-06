import { describe, expect, it } from 'vitest';
import { bucket, dayStart, digestText, fmtDue, parseDue } from './tasks';

// 2026-12-07 10:00 по Казахстану = 05:00 UTC
const now = new Date('2026-12-07T05:00:00Z');
const at = (iso: string) => new Date(iso);

describe('задачи и напоминания', () => {
  it('сутки считаются по Казахстану: полночь в UTC+5', () => {
    expect(dayStart(now).toISOString()).toBe('2026-12-06T19:00:00.000Z');
  });
  it('раскладка: просрочено, сегодня, ближайшие дни, без срока', () => {
    const b = bucket([
      { title: 'вчера', dueAt: at('2026-12-06T10:00:00Z') },
      { title: 'сегодня', dueAt: at('2026-12-07T12:00:00Z') },
      { title: 'послезавтра', dueAt: at('2026-12-09T05:00:00Z') },
      { title: 'через неделю', dueAt: at('2026-12-14T05:00:00Z') },
      { title: 'без срока', dueAt: null },
    ], now);
    expect(b.overdue.map((t) => t.title)).toEqual(['вчера']);
    expect(b.today.map((t) => t.title)).toEqual(['сегодня']);
    expect(b.soon.map((t) => t.title)).toEqual(['послезавтра']);
    expect(b.nodue.map((t) => t.title)).toEqual(['без срока']);
  });
  it('утром шлём всё, в обед и вечером только горящее', () => {
    const tasks = [{ title: 'а', dueAt: at('2026-12-07T12:00:00Z') }, { title: 'б', dueAt: null }];
    expect(digestText(tasks, 'morning', now)).toMatch(/Без срока/);
    expect(digestText(tasks, 'noon', now)).not.toMatch(/Без срока/);
    expect(digestText([{ title: 'б', dueAt: null }], 'evening', now)).toBeNull();
    expect(digestText([], 'morning', now)).toMatch(/нет/);
  });
  it('срок в сообщении по времени Казахстана', () => {
    expect(fmtDue(at('2026-12-07T12:00:00Z'))).toBe('07.12 17:00');
  });
  it('срок из таблицы: ISO и дд.мм.гггг, время Казахстана; мусор → null', () => {
    expect(parseDue('2026-12-07 17:00')?.toISOString()).toBe('2026-12-07T12:00:00.000Z');
    expect(parseDue('07.12.2026 17:00')?.toISOString()).toBe('2026-12-07T12:00:00.000Z');
    expect(parseDue('2026-12-07')?.toISOString()).toBe('2026-12-07T04:00:00.000Z');
    expect(parseDue('завтра')).toBeNull();
    expect(parseDue('')).toBeNull();
    expect(parseDue('32.13.2026')).toBeNull();
  });
});
