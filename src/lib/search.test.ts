import { describe, expect, it } from 'vitest';
import { dateToken, maskPhone, matchesQuery, type SearchDoc } from './search';

const doc: SearchDoc = { text: ['Динара Ахметова', 'Большой зал'], phones: ['+7 701 555-01-88'], ids: ['990101300123'], dates: ['2027-06-20'] };

describe('поиск для бота', () => {
  it('имя и фамилия в любом порядке и регистре, ё = е', () => {
    expect(matchesQuery(doc, 'ахметова динара')).toBe(true);
    expect(matchesQuery(doc, 'ДИНАР')).toBe(true);
    expect(matchesQuery(doc, 'динара сергеева')).toBe(false);
  });
  it('телефон в любом формате, хоть частью', () => {
    expect(matchesQuery(doc, '87015550188')).toBe(true);
    expect(matchesQuery(doc, '+7 (701) 555')).toBe(true);
    expect(matchesQuery(doc, '0188')).toBe(true);
    expect(matchesQuery(doc, '999')).toBe(false);
  });
  it('ИИН и дата, зал', () => {
    expect(matchesQuery(doc, '990101300123')).toBe(true);
    expect(matchesQuery(doc, '20.06.2027')).toBe(true);
    expect(matchesQuery(doc, '21.06.2027')).toBe(false);
    expect(matchesQuery(doc, 'большой 2027-06')).toBe(true);
  });
  it('пустой запрос находит всё, две цифры не ищутся', () => {
    expect(matchesQuery(doc, '  ')).toBe(true);
    expect(matchesQuery(doc, '88')).toBe(false);
  });
  it('дата и маска телефона', () => {
    expect(dateToken('5.6.2027')).toBe('2027-06-05');
    expect(dateToken('вчера')).toBeNull();
    expect(maskPhone('+7 701 555-01-88')).toBe('…0188');
  });
});
