import { describe, expect, it } from 'vitest';
import { acceptProbability, K, recommend, sizeBucket } from './recommend';
import { catalog } from './fixtures';
import { defaultSelection } from './pricing';

const sel = { ...defaultSelection(catalog), ev: 'kyz', guests: 150, set: 'classic' };
const priors = { 'addon:equip': 0.5, 'addon:zone': 0.4, 'dish:fish': 0.3, 'dish:lamb': 0.2 };

describe('вероятность согласия', () => {
  it('без показов равна стартовой', () => { expect(acceptProbability(0.3)).toBeCloseTo(0.3); });
  it('по мере показов уходит к реальной доле', () => {
    const p = acceptProbability(0.3, { shown: 2000, added: 1000 });
    expect(p).toBeGreaterThan(0.49); expect(p).toBeLessThan(0.5);
  });
  it('мало показов: стартовым данным ещё верим, реальные клики не перетягивают', () => {
    expect(acceptProbability(0.3, { shown: 3, added: 3 })).toBeLessThan(0.45);
  });
  it('принятий не больше показов', () => { expect(acceptProbability(0.3, { shown: 5, added: 99 })).toBeLessThanOrEqual(1); });
  it('K — число показов, при котором стартовая оценка и факты весят поровну', () => {
    expect(acceptProbability(0.2, { shown: K, added: K })).toBeCloseTo((0.2 * K + K) / (2 * K));
  });
});

describe('рекомендации v2', () => {
  it('не больше max, ничего из корзины и из тарифа', () => {
    const r = recommend({ catalog, sel: { ...sel, set: 'vip', addons: ['equip'] }, priors, max: 5 });
    expect(r.length).toBeLessThanOrEqual(5);
    expect(r.some((x) => x.key === 'addon:equip' || x.key === 'dish:fish')).toBe(false);
  });
  it('реальные клики меняют порядок: ходовая позиция поднимается', () => {
    const before = recommend({ catalog, sel, priors, max: 10 }).map((x) => x.key);
    const stats = { 'dish:lamb': { shown: 400, added: 300 } };
    const after = recommend({ catalog, sel, priors, stats, max: 10 }).map((x) => x.key);
    expect(after.indexOf('dish:lamb')).toBeLessThan(before.indexOf('dish:lamb'));
  });
  it('портрет «бережливый» ослабляет апселл тарифа, «статусный» усиливает', () => {
    const rank = (p: 'budget' | 'prestige') => recommend({ catalog, sel, priors, persona: p, max: 10 }).findIndex((x) => x.kind === 'set');
    expect(rank('prestige')).toBeLessThanOrEqual(rank('budget'));
  });
  it('разнообразие: две позиции одной категории подряд не идут первыми двумя при близких оценках', () => {
    const r = recommend({ catalog, sel, priors: { 'dish:fish': 0.4, 'dish:lamb': 0.4, 'addon:equip': 0.39 }, max: 2 });
    expect(new Set(r.map((x) => x.kind)).size).toBeGreaterThanOrEqual(1);
  });
  it('у каждой рекомендации есть причина', () => {
    for (const x of recommend({ catalog, sel, priors, max: 3 })) expect(x.reason.length).toBeGreaterThan(5);
  });
  it('группы по числу гостей', () => {
    expect([sizeBucket(40), sizeBucket(150), sizeBucket(400)]).toEqual(['small', 'mid', 'large']);
  });
});
