import { describe, expect, it } from 'vitest';
import { calc, clampGuests, fmtShort, hallFor, tablesFor, MAX_GUESTS, defaultSelection } from './pricing';
import { catalog } from './fixtures';

const base = { ...defaultSelection(catalog), ev: 'kyz', guests: 350, set: 's22' };

describe('столы', () => {
  it('12 гостей за столом, округление вверх', () => {
    expect(tablesFor(12)).toBe(1);
    expect(tablesFor(13)).toBe(2);
    expect(tablesFor(350)).toBe(30);
  });
});

describe('calc', () => {
  it('база = гости × цена сета', () => {
    expect(calc(catalog, base).total).toBe(350 * 22000);
  });
  it('услуга — фиксированная цена, блюдо — цена за стол', () => {
    const r = calc(catalog, { ...base, addons: ['decor'], dishes: ['lamb'] });
    expect(r.total).toBe(350 * 22000 + 450000 + 35000 * 30);
    expect(r.lines.map((l) => l.id)).toEqual(['decor', 'lamb']);
  });
  it('блюдо, входящее в сет, не оплачивается второй раз', () => {
    const r = calc(catalog, { ...base, set: 's27', dishes: ['fish'] });
    expect(r.total).toBe(350 * 27000);
    expect(r.lines).toHaveLength(0);
  });
  it('пустой выбор не падает', () => {
    expect(calc(catalog, { ...base, addons: [], dishes: [] }).lines).toEqual([]);
  });
});

describe('hallFor', () => {
  it('подбирает первый подходящий по вместимости зал', () => {
    expect(hallFor(catalog.halls, 100).hall?.id).toBe('ball');
    expect(hallFor(catalog.halls, 241).hall?.id).toBe('grand');
    expect(hallFor(catalog.halls, 700).hall?.id).toBe('grand');
  });
  it('Resto Bar без вместимости не участвует в подборе', () => {
    expect(hallFor(catalog.halls, 50).suitable.some((h) => h.id === 'resto')).toBe(false);
  });
  it('ручной выбор действует, пока зал вмещает гостей', () => {
    expect(hallFor(catalog.halls, 300, 'garden').hall?.id).toBe('garden');
    expect(hallFor(catalog.halls, 500, 'garden').hall?.id).toBe('grand'); // Elite Garden уже мал
  });
  it('больше любого зала: fits=false', () => {
    expect(hallFor(catalog.halls, 701).fits).toBe(false);
  });
});

describe('прочее', () => {
  it('гостей не больше MAX_GUESTS (700) и не меньше 20', () => {
    expect(MAX_GUESTS).toBe(700);
    expect(clampGuests(5000)).toBe(700);
    expect(clampGuests(1)).toBe(20);
  });
  it('короткая сумма для плашек', () => {
    expect(fmtShort(7_700_000)).toContain('7,7');
    expect(fmtShort(450_000)).toContain('450');
  });
});
