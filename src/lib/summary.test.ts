import { describe, expect, it } from 'vitest';
import { buildSummary, type LeadRow } from './summary';

const NOW = new Date('2027-06-10T12:00:00Z');
const lead = (id: string, status: string, hoursAgo: number): LeadRow => ({ id, name: id, event: 'Юбилей', guests: 100, total: 1_000_000, status, createdAt: new Date(NOW.getTime() - hoursAgo * 3_600_000) });

describe('сводка для бота', () => {
  it('считает по статусам без архива и отмен', () => {
    const s = buildSummary([lead('a', 'new', 1), lead('b', 'in_work', 5), lead('c', 'archived', 2), lead('d', 'cancelled', 3)], [], NOW);
    expect(s.counts).toEqual({ new: 1, in_work: 1 });
    expect(s.recent.map((r) => r.id)).toEqual(['a', 'b']);
  });
  it('«ждут ответа» только новые старше двух часов', () => {
    const s = buildSummary([lead('fresh', 'new', 1), lead('old', 'new', 3), lead('work', 'in_work', 30)], [], NOW);
    expect(s.waiting).toBe(1);
  });
  it('ближайшие банкеты: будущие, по возрастанию даты, мусор пропущен', () => {
    const c = (d: string, hall = 'Большой зал') => ({ signerName: 'Динара', terms: { eventDate: d, hallName: hall } });
    const s = buildSummary([], [c('2027-07-01'), c('2027-06-20'), c('2027-05-01'), c('вчера'), { signerName: null, terms: null }], NOW);
    expect(s.signed).toBe(5);
    expect(s.upcoming.map((u) => u.date)).toEqual(['20.06.2027', '01.07.2027']);
  });
  it('в сводке нет телефонов', () => {
    expect(JSON.stringify(buildSummary([lead('a', 'new', 1)], [], NOW))).not.toMatch(/phone|\+7/);
  });
  it('анкета блюд: банкет в ближайшие 14 дней без выбранных блюд', () => {
    const c = (id: string, d: string) => ({ signerName: id, leadId: id, terms: { eventDate: d } });
    const s = buildSummary([], [c('a', '2027-06-20'), c('b', '2027-06-24'), c('c', '2027-06-30'), c('d', '2027-06-09')], NOW, new Set(['b']));
    expect(s.menuDue).toEqual([{ date: '20.06.2027', daysLeft: 10, signer: 'a' }]);
  });
});
