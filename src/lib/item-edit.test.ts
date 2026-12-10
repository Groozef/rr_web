import { describe, expect, it } from 'vitest';
import { parseAddonInput, parseCategoryInput, parseDishInput } from './item-edit';

describe('допы, блюда и категории из админки', () => {
  it('доп: название и целая цена обязательны, вид из списка', () => {
    expect('error' in parseAddonInput({ name: '', price: 1 })).toBe(true);
    expect('error' in parseAddonInput({ name: 'Фото', price: '1,5' })).toBe(true);
    expect('error' in parseAddonInput({ name: 'Фото', price: 1, mode: 'hack' })).toBe(true);
    const ok = parseAddonInput({ name: ' Ведущий ', price: '150 000', mode: 'from', note: ' ', imageUrl: '' });
    expect('data' in ok && ok.data).toMatchObject({ name: 'Ведущий', price: 150000, mode: 'from', note: null, imageUrl: null, sort: 0 });
  });

  it('блюдо: категория обязательна, пометка по умолчанию «на стол»', () => {
    expect('error' in parseDishInput({ name: 'Плов', pricePerTable: 100 })).toBe(true);
    const ok = parseDishInput({ name: 'Плов', categoryId: 'hot', pricePerTable: '12 000', popular: 'true' });
    expect('data' in ok && ok.data).toMatchObject({ name: 'Плов', categoryId: 'hot', pricePerTable: 12000, note: 'на стол', popular: true, active: true });
  });

  it('фото принимается только как наша ссылка', () => {
    expect('error' in parseDishInput({ name: 'A', categoryId: 'c', pricePerTable: 1, imageUrl: 'https://evil.example/a.png' })).toBe(true);
    expect('error' in parseAddonInput({ name: 'A', price: 1, imageUrl: 'javascript:1' })).toBe(true);
    const ok = parseAddonInput({ name: 'A', price: 1, imageUrl: '/api/img/cm1abcdefghijk123' });
    expect('data' in ok && ok.data.imageUrl).toBe('/api/img/cm1abcdefghijk123');
  });

  it('категория: название обязательно', () => {
    expect('error' in parseCategoryInput({ name: ' ' })).toBe(true);
    expect('data' in parseCategoryInput({ name: 'Горячее', sort: '3' })).toBe(true);
  });
});
