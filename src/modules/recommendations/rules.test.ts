import { describe, expect, it } from 'vitest';
import { pickRecommendations } from './rules';
import { catalog } from '@/lib/fixtures';
import { defaultSelection } from '@/lib/pricing';

const sel = { ...defaultSelection(catalog), ev: 'kyz', guests: 350, set: 'classic' };
const scores = { 'addon:equip': 10, 'addon:zone': 9, 'dish:fish': 8, 'dish:lamb': 7 };

describe('рекомендации v1', () => {
  it('не больше трёх', () => {
    expect(pickRecommendations({ catalog, sel, scores }).length).toBeLessThanOrEqual(3);
  });
  it('апселл: следующее по цене меню, разница × гостей, и он сильнее всего меняет сумму', () => {
    const [first] = pickRecommendations({ catalog, sel, scores });
    expect(first).toMatchObject({ kind: 'set', id: 'exclusive', amount: 6000 * 350 });
  });
  it('на старшем меню апселла нет', () => {
    const recs = pickRecommendations({ catalog, sel: { ...sel, set: 'vip' }, scores });
    expect(recs.some((r) => r.kind === 'set')).toBe(false);
  });
  it('не предлагает то, что уже в корзине', () => {
    const recs = pickRecommendations({ catalog, sel: { ...sel, addons: ['equip'], dishes: ['lamb'] }, scores });
    expect(recs.some((r) => r.key === 'addon:equip' || r.key === 'dish:lamb')).toBe(false);
  });
  it('не предлагает блюдо, которое входит в меню', () => {
    const recs = pickRecommendations({ catalog, sel: { ...sel, set: 'vip' }, scores });
    expect(recs.some((r) => r.key === 'dish:fish')).toBe(false);
  });
  it('цена оборудования зависит от зала', () => {
    const grand = pickRecommendations({ catalog, sel, scores: { 'addon:equip': 5 }, max: 5 }); // 350 гостей → Grand
    expect(grand.find((r) => r.key === 'addon:equip')?.amount).toBe(400000);
    const small = pickRecommendations({ catalog, sel: { ...sel, guests: 150 }, scores: { 'addon:equip': 5 }, max: 5 }); // малый зал
    expect(small.find((r) => r.key === 'addon:equip')?.amount).toBe(350000);
  });
  it('сортировка по влиянию на сумму', () => {
    const recs = pickRecommendations({ catalog, sel, scores, max: 5 });
    const amounts = recs.map((r) => r.amount);
    expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
  });
  it('цена блюда считается на все столы', () => {
    const recs = pickRecommendations({ catalog, sel, scores: { 'dish:lamb': 5 }, max: 5 });
    expect(recs.find((r) => r.key === 'dish:lamb')?.amount).toBe(35000 * 30);
  });
  it('без весов остаётся только апселл', () => {
    const recs = pickRecommendations({ catalog, sel, scores: {} });
    expect(recs.map((r) => r.kind)).toEqual(['set']);
  });
});
