import { describe, expect, it } from 'vitest';
import { buildAnalytics, type ALead } from './analytics';

const L = (id: string, status: string, over: Partial<ALead> = {}): ALead => ({ id, createdAt: new Date('2026-12-08T10:00:00Z'), status, total: 1_000_000, guests: 100, eventId: 'kyz', callSlot: null, callResult: null, source: null, ...over });

describe('аналитика', () => {
  const leads = [L('a', 'new'), L('b', 'in_work', { callSlot: 1, callResult: 'reached' }), L('c', 'confirmed', { callSlot: 1, callResult: 'missed', eventId: 'uilenu' }), L('d', 'confirmed', { source: 'instagram' })];
  const contracts = [{ leadId: 'c', status: 'signed', terms: { total: 3_000_000 }, signedAt: new Date() }, { leadId: 'd', status: 'draft', terms: { total: 9 }, signedAt: null }];
  const payments = [{ contractId: 'k1', amount: 1_500_000, createdAt: new Date() }];
  const a = buildAnalytics({ leads, contracts, payments, logs: [], contractIdToLead: { k1: 'c' } });

  it('воронка считает долю от заявок', () => {
    expect(a.funnel.map((f) => f.n)).toEqual([4, 3, 1, 1]);
    expect(a.funnel[2].pct).toBe(25);
  });
  it('деньги: подписано, получено, ждём', () => {
    expect(a.money).toMatchObject({ signedTotal: 3_000_000, prepaid: 1_500_000, pending: 1_500_000, avgCheck: 1_000_000 });
  });
  it('по видам мероприятий и источникам', () => {
    expect(a.byEvent[0]).toMatchObject({ id: 'kyz', n: 3 });
    expect(a.bySource.find((s) => s.name === 'instagram')?.n).toBe(1);
  });
  it('окна звонка: доля дозвонившихся только по отмеченным', () => {
    expect(a.calls[1]).toMatchObject({ n: 2, reached: 1, missed: 1, rate: 50 });
    expect(a.calls[0].rate).toBeNull();
  });
  it('рекомендации: показы и клики, CTR', () => {
    const r = buildAnalytics({ leads: [], contracts: [], payments: [], logs: [{ type: 'rec_shown', payload: { key: 'addon:cake' } }, { type: 'rec_shown', payload: { key: 'addon:cake' } }, { type: 'rec_click', payload: { key: 'addon:cake' } }] });
    expect(r.recs[0]).toMatchObject({ key: 'addon:cake', shown: 2, clicks: 1, ctr: 50 });
  });
  it('пустые данные не ломают расчёт', () => {
    const e = buildAnalytics({ leads: [], contracts: [], payments: [], logs: [] });
    expect(e.funnel[0].n).toBe(0); expect(e.money.avgCheck).toBe(0);
  });
});
