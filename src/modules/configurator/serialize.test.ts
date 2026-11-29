import { describe, expect, it } from 'vitest';
import { fromParams, hasCartParams, sanitize, toQuery } from './serialize';
import { catalog } from '@/lib/fixtures';
import { defaultSelection } from '@/lib/pricing';

const sel = { ...defaultSelection(catalog), ev: 'kyz', guests: 350, set: 's27', dishes: ['fish', 'lamb'], addons: ['decor'], date: '2027-05-01', hall: 'grand' };

describe('ссылка на корзину', () => {
  it('сериализация в читаемый вид', () => {
    expect(toQuery({ ...sel, date: '', hall: undefined })).toBe('event=kyz&guests=350&set=s27&dish=fish,lamb&add=decor');
  });
  it('туда и обратно без потерь', () => {
    const p = new URLSearchParams(toQuery(sel));
    expect(sanitize(fromParams(p), catalog)).toEqual({ ev: 'kyz', guests: 350, set: 's27', dishes: ['fish', 'lamb'], addons: ['decor'], date: '2027-05-01', hall: 'grand' });
  });
  it('понимает старые параметры a и d', () => {
    const got = fromParams(new URLSearchParams('a=decor&d=fish'));
    expect(got.addons).toEqual(['decor']);
    expect(got.dishes).toEqual(['fish']);
  });
  it('выкидывает неизвестное и мусор', () => {
    const p = new URLSearchParams('event=nope&set=zzz&guests=99999&dish=fish,hack&add=,,&date=bad&hall=resto');
    const got = sanitize(fromParams(p), catalog);
    expect(got.ev).toBeUndefined();
    expect(got.set).toBeUndefined();
    expect(got.guests).toBe(700);
    expect(got.dishes).toEqual(['fish']);
    expect(got.addons).toEqual([]);
    expect(got.date).toBeUndefined();
    expect(got.hall).toBeUndefined(); // Resto Bar не бронируется через конструктор
  });
  it('определяет, есть ли в ссылке корзина', () => {
    expect(hasCartParams(new URLSearchParams('mode=present'))).toBe(false);
    expect(hasCartParams(new URLSearchParams('set=s27'))).toBe(true);
  });
});
