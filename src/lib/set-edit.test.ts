import { describe, expect, it } from 'vitest';
import { cleanSections, parseSetInput, secFromForm, secToForm, textToLines } from './set-edit';

describe('тарифы из админки', () => {
  it('выбор клиента (pick, варианты, своё блюдо) при сохранении не теряется', () => {
    const src = [
      { title: 'Салаты', lines: ['Цезарь'], pick: 3, options: ['Цезарь', 'Греческий', 'Оливье'] },
      { title: '2-е горячее блюдо', lines: [], pick: 1, options: ['Плов'], other: true },
      { title: 'Напитки', lines: ['Вода'] },
    ];
    expect(cleanSections(JSON.parse(JSON.stringify(src)))).toEqual(src);
  });

  it('раздел без заголовка пропускается, мусор в pick и options отбрасывается', () => {
    expect(cleanSections([{ title: '  ', lines: ['x'] }, { title: 'A', lines: [' b ', ''], pick: 'много', options: [''] }])).toEqual([{ title: 'A', lines: ['b'] }]);
    expect(cleanSections('nope')).toBe('bad');
    expect(cleanSections([1])).toBe('bad');
  });

  it('форма раздела туда и обратно не меняет данные (в том числе длинные списки вариантов)', () => {
    const options = Array.from({ length: 12 }, (_, i) => `Салат ${i + 1}`);
    const src = [{ title: 'Салаты', lines: ['Цезарь', 'Греческий'], pick: 3, options }, { title: '2-е горячее', lines: [], pick: 1, options: ['Плов'], other: true }, { title: 'Напитки', lines: ['Вода'] }];
    expect(src.map((s) => secFromForm(secToForm(s)))).toEqual(src);
  });

  it('строки из текстового поля', () => {
    expect(textToLines('\n Салат \n\n Плов  \n')).toEqual(['Салат', 'Плов']);
    expect(textToLines('')).toEqual([]);
  });

  it('название и цена обязательны, цена целая', () => {
    expect('error' in parseSetInput({ name: '', pricePerGuest: 100 })).toBe(true);
    expect('error' in parseSetInput({ name: 'A', pricePerGuest: '12,5' })).toBe(true);
    expect('error' in parseSetInput({ name: 'A', pricePerGuest: -1 })).toBe(true);
    const ok = parseSetInput({ name: ' Premium ', pricePerGuest: '17 500', badge: ' ', ctaLabel: '' });
    expect('data' in ok && ok.data.pricePerGuest).toBe(17500);
    expect('data' in ok && ok.data.name).toBe('Premium');
    expect('data' in ok && ok.data.badge).toBeNull();
  });

  it('фото принимается только как наша ссылка', () => {
    expect('error' in parseSetInput({ name: 'A', pricePerGuest: 1, imageUrl: 'https://evil.example/x.png' })).toBe(true);
    const ok = parseSetInput({ name: 'A', pricePerGuest: 1, imageUrl: '/api/img/cm1abcdefghijk123' });
    expect('data' in ok && ok.data.imageUrl).toBe('/api/img/cm1abcdefghijk123');
  });

  it('без поля состава сохраняется текущий состав, а не затирается', () => {
    const cur = [{ title: 'X', lines: ['y'], pick: 2 }];
    const ok = parseSetInput({ name: 'A', pricePerGuest: 1 }, cur);
    expect('data' in ok && ok.data.details).toEqual(cur);
    expect('error' in parseSetInput({ name: 'A', pricePerGuest: 1, sections: 'text' })).toBe(true);
  });
});
