import { describe, expect, it } from 'vitest';
import { definedOnly, parseCatalogEdit } from './catalog-edit';

describe('правки каталога', () => {
  it('цена принимается числом и строкой с пробелами, мусор отвергается', () => {
    expect(parseCatalogEdit({ kind: 'set', id: 'vip', data: { pricePerGuest: '35 000' } })).toEqual({ kind: 'set', id: 'vip', data: { name: undefined, pricePerGuest: 35000, description: undefined } });
    for (const bad of ['', 'abc', -1, 1.5, 1e12, '12,5']) {
      expect('error' in parseCatalogEdit({ kind: 'set', id: 'vip', data: { pricePerGuest: bad } })).toBe(true);
    }
  });
  it('название не может стать пустым, вид услуги из списка', () => {
    expect(parseCatalogEdit({ kind: 'addon', id: 'x', data: { name: '   ' } })).toEqual({ error: 'Название не может быть пустым' });
    expect('error' in parseCatalogEdit({ kind: 'addon', id: 'x', data: { mode: 'free' } })).toBe(true);
    const ok = parseCatalogEdit({ kind: 'addon', id: 'x', data: { mode: 'from', note: '' } });
    expect(ok).toMatchObject({ kind: 'addon', data: { mode: 'from', note: null } });
  });
  it('блюдо: «показывать» из выпадающего списка превращается в булево', () => {
    expect(parseCatalogEdit({ kind: 'dish', id: 'd', data: { active: 'false' } })).toMatchObject({ data: { active: false } });
    expect('error' in parseCatalogEdit({ kind: 'dish', id: 'd', data: { active: 'maybe' } })).toBe(true);
  });
  it('пустой запрос и неизвестный раздел отвергаются; неуказанные поля не затираются', () => {
    expect('error' in parseCatalogEdit(null)).toBe(true);
    expect('error' in parseCatalogEdit({ kind: 'hall', id: 'x', data: {} })).toBe(true);
    expect(definedOnly({ a: 1, b: undefined, c: null })).toEqual({ a: 1, c: null });
  });
});
