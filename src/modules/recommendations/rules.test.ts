import { describe, expect, it } from 'vitest';
import { pickRecommendations } from './rules';
import { catalog } from '@/lib/fixtures';
import { defaultSelection } from '@/lib/pricing';

const sel = { ...defaultSelection(catalog), ev: 'kyz', guests: 350, set: 's22' };
const scores = { 'addon:decor': 10, 'addon:zone': 9, 'dish:fish': 8, 'dish:lamb': 7 };

describe('рекомендации v1', () => {
  it('не больше трёх', () => {
    expect(pickRecommendations({ catalog, sel, scores }).length).toBeLessThanOrEqual(3);
  });
  it('апселл сета: разница × гостей, и он сильнее всего меняет сумму', () => {
    const [first] = pickRecommendations({ catalog, sel, scores });
    expect(first).toMatchObject({ kind: 'set', id: 's27', amount: 5000 * 350 });
  });
  it('не предлагает то, что уже в корзине', () => {
    const recs = pickRecommendations({ catalog, sel: { ...sel, addons: ['decor'], dishes: ['lamb'] }, scores });
    expect(recs.some((r) => r.key === 'addon:decor' || r.key === 'dish:lamb')).toBe(false);
  });
  it('не предлагает блюдо, которое входит в сет, и апселл исчезает на старшем сете', () => {
    const recs = pickRecommendations({ catalog, sel: { ...sel, set: 's27' }, scores });
    expect(recs.some((r) => r.key === 'dish:fish')).toBe(false);
    expect(recs.some((r) => r.kind === 'set')).toBe(false);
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
