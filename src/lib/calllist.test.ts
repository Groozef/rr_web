import { describe, expect, it } from 'vitest';
import { buildCallList, type CallLead } from './calllist';

const L = (id: string, callDay: string, callSlot: number, callResult: string | null = null): CallLead =>
  ({ id, name: id, phone: '77010000000', guests: 50, total: 1, callDay, callSlot, callResult, event: { name: 'Той' } });

// 12 декабря 2026, 14:00 по Шымкенту = 09:00 UTC; идёт окно 1 (13:00–14:30)
const now = new Date('2026-12-12T09:00:00Z');

describe('кому звонить', () => {
  it('прошедшее окно без отметки и недозвон попадают в «не дозвонились»', () => {
    const r = buildCallList([L('a', '2026-12-12', 0), L('b', '2026-12-12', 0, 'missed'), L('c', '2026-12-12', 0, 'reached')], now);
    expect(r.missed.map((x) => x.id).sort()).toEqual(['a', 'b']);
    expect(r.upcoming.map((x) => x.id)).toEqual(['c']);
  });
  it('текущее и будущие окна не считаются прошедшими', () => {
    const r = buildCallList([L('now', '2026-12-12', 1), L('later', '2026-12-12', 3), L('tom', '2026-12-13', 0)], now);
    expect(r.missed).toHaveLength(0);
    expect(r.upcoming).toHaveLength(3);
    expect(r.cur).toBe(1);
  });
  it('вчерашние неотмеченные и недозвоны видны', () => {
    const r = buildCallList([L('y1', '2026-12-11', 3), L('y2', '2026-12-11', 2, 'reached')], now);
    expect(r.missed.map((x) => x.id)).toEqual(['y1']);
  });
  it('после последнего окна всё сегодняшнее без результата — в недозвонах', () => {
    const late = new Date('2026-12-12T17:00:00Z'); // 22:00 по Шымкенту
    expect(buildCallList([L('e', '2026-12-12', 3)], late).missed).toHaveLength(1);
  });
});
