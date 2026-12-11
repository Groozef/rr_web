import { describe, expect, it } from 'vitest';
import { addonPrice, calc, clampGuests, fmtShort, hallFor, tablesFor, MAX_GUESTS, MIN_GUESTS, defaultSelection } from './pricing';
import { catalog } from './fixtures';

const base = { ...defaultSelection(catalog), ev: 'kyz', guests: 350, set: 'classic' };

describe('столы', () => {
  it('12 гостей за столом, округление вверх', () => {
    expect(tablesFor(12)).toBe(1);
    expect(tablesFor(13)).toBe(2);
    expect(tablesFor(350)).toBe(30);
  });
});

describe('calc', () => {
  it('база = гости × цена меню', () => {
    expect(calc(catalog, base).total).toBe(350 * 24000);
    expect(calc(catalog, { ...base, set: 'vip' }).total).toBe(350 * 35000);
  });
  it('оборудование стоит по залу: малый зал 350 000, большой 400 000', () => {
    const small = calc(catalog, { ...base, guests: 150, addons: ['equip'] });
    expect(small.hall?.id).toBe('ball');
    expect(small.total).toBe(150 * 24000 + 350000);
    const big = calc(catalog, { ...base, guests: 350, addons: ['equip'] });
    expect(big.hall?.id).toBe('grand');
    expect(big.total).toBe(350 * 24000 + 400000);
  });
  it('при ручном выборе зала цена оборудования следует за залом', () => {
    const r = calc(catalog, { ...base, guests: 150, hall: 'grand', addons: ['equip'] });
    expect(r.hall?.id).toBe('grand');
    expect(r.extras).toBe(400000);
  });
  it('услуга без цены по залам берёт общую цену', () => {
    expect(calc(catalog, { ...base, addons: ['zone'] }).extras).toBe(150000);
    expect(addonPrice({ price: 100 }, 'grand')).toBe(100);
  });
  it('блюдо — цена за стол, а входящее в меню не оплачивается второй раз', () => {
    expect(calc(catalog, { ...base, dishes: ['lamb'] }).extras).toBe(35000 * 30);
    const vip = calc(catalog, { ...base, set: 'vip', dishes: ['fish'] });
    expect(vip.lines).toHaveLength(0);
    expect(vip.total).toBe(350 * 35000);
  });
  it('пустой выбор не падает', () => {
    expect(calc(catalog, { ...base, addons: [], dishes: [] }).lines).toEqual([]);
  });
});

describe('hallFor', () => {
  it('малый зал до 228 гостей, дальше большой до 700', () => {
    expect(hallFor(catalog.halls, 100).hall?.id).toBe('ball');
    expect(hallFor(catalog.halls, 228).hall?.id).toBe('ball');
    expect(hallFor(catalog.halls, 229).hall?.id).toBe('grand');
    expect(hallFor(catalog.halls, 700).hall?.id).toBe('grand');
  });
  it('лаундж-бар без вместимости не участвует в подборе', () => {
    expect(hallFor(catalog.halls, 100).suitable.some((h) => h.id === 'lounge')).toBe(false);
  });
  it('ручной выбор действует, пока зал вмещает гостей', () => {
    expect(hallFor(catalog.halls, 150, 'grand').hall?.id).toBe('grand');
    expect(hallFor(catalog.halls, 300, 'ball').hall?.id).toBe('grand'); // малый зал уже мал
  });
  it('больше любого зала: fits=false', () => {
    expect(hallFor(catalog.halls, 701).fits).toBe(false);
  });
});

describe('прочее', () => {
  it('гостей от 100 до 700', () => {
    expect(MIN_GUESTS).toBe(100);
    expect(MAX_GUESTS).toBe(700);
    expect(clampGuests(5000)).toBe(700);
    expect(clampGuests(1)).toBe(100);
  });
  it('короткая сумма для плашек', () => {
    expect(fmtShort(8_400_000)).toContain('8,4');
    expect(fmtShort(450_000)).toContain('450');
  });
});

describe('обязательные и автоматические позиции', () => {
  it('включённая услуга и бой посуды входят в итог без выбора клиента', async () => {
    const { calc: c } = await import('./pricing');
    const cat = {
      events: [], halls: [{ id: 'g', name: 'Большой', capacity: 700, note: null, imageUrl: null }],
      sets: [{ id: 's', name: 'S', pricePerGuest: 1000, description: '', badge: null, sections: [], dishIds: [] }], categories: [], dishes: [],
      addons: [
        { id: 'equip', name: 'Свет', price: 350000, hallPrices: { g: 400000 }, mode: 'included' },
        { id: 'breakage', name: 'Бой посуды', price: 30000, mode: 'auto' },
        { id: 'buffet', name: 'Фуршет', price: 0, mode: 'request' },
      ],
    } as never;
    const r = c(cat, { ev: 'x', guests: 100, set: 's', addons: ['buffet'], dishes: [] });
    expect(r.total).toBe(100 * 1000 + 400000 + 30000);
    expect(r.lines.find((l) => l.id === 'equip')?.fixed).toBe(true);
    expect(r.lines.find((l) => l.id === 'buffet')?.request).toBe(true);
  });
});
