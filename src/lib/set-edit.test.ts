import { describe, expect, it } from 'vitest';
import { parseSetInput, sectionsToText, textToSections } from './set-edit';

describe('тарифы из админки', () => {
  it('состав превращается в текст и обратно без потерь', () => {
    const src = [{ title: 'Холодные закуски', lines: ['Сёмга', 'Ассорти'] }, { title: 'Горячее', lines: ['Бешбармак'] }];
    expect(textToSections(sectionsToText(src))).toEqual(src);
  });

  it('пустые блоки и лишние пробелы не создают пустых разделов', () => {
    expect(textToSections('\n\n  Салаты  \n Цезарь \n\n\n\n')).toEqual([{ title: 'Салаты', lines: ['Цезарь'] }]);
    expect(textToSections('')).toEqual([]);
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
    const cur = [{ title: 'X', lines: ['y'] }];
    const ok = parseSetInput({ name: 'A', pricePerGuest: 1 }, cur);
    expect('data' in ok && ok.data.details).toEqual(cur);
  });
});
