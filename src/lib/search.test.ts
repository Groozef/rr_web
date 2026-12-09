import { describe, expect, it } from 'vitest';
import { canon, dateToken, looseMatch, maskPhone, matchesQuery, type SearchDoc } from './search';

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

  it('казахские названия находятся, как бы менеджер их ни написал', () => {
    const uilenu: SearchDoc = { text: ['Асем Нуркенова', 'Үйлену той', 'Большой зал'], phones: [], ids: [], dates: [] };
    for (const q of ['үйлену', 'уйлену', 'Уйлену той', 'uilenu', 'Uylenu', 'уилену', 'уйлену тоий']) expect(matchesQuery(uilenu, q), q).toBe(true);
    const kyz: SearchDoc = { text: ['Қыз ұзату'], phones: [], ids: [], dates: [] };
    for (const q of ['кыз узату', 'қыз ұзату', 'kyz uzatu', 'Кыз  узату']) expect(matchesQuery(kyz, q), q).toBe(true);
    const sundet: SearchDoc = { text: ['Сүндет той'], phones: [], ids: [], dates: [] };
    for (const q of ['сундет', 'сүндет', 'sundet', 'сундт']) expect(matchesQuery(sundet, q), q).toBe(true);
  });

  it('имена: двойные буквы, латиница, опечатка в длинном слове', () => {
    expect(matchesQuery(doc, 'dinara')).toBe(true);
    expect(matchesQuery(doc, 'ахмедова')).toBe(true); // одна опечатка
    expect(matchesQuery(doc, 'Ahmetova Dinara')).toBe(true);
    expect(matchesQuery(doc, 'динара ахметова большой')).toBe(true);
  });

  it('разные слова не склеиваются: короткие слова без допуска на опечатку', () => {
    expect(matchesQuery(doc, 'дина')).toBe(true); // начало слова
    expect(matchesQuery(doc, 'сергеева')).toBe(false);
    expect(matchesQuery(doc, 'малый')).toBe(false);
    expect(matchesQuery({ text: ['Алия'], phones: [], ids: [], dates: [] }, 'алма')).toBe(false);
  });

  it('канонический вид и простой поиск по строке', () => {
    expect(canon('Қыз Ұзату')).toBe(canon('kyz uzatu'));
    expect(canon("Д'Артаньян")).toBe('дартанян');
    expect(looseMatch('Үйлену той · Большой зал · 20.06.2027', 'уйлену большой')).toBe(true);
    expect(looseMatch('Қыз ұзату', 'сундет')).toBe(false);
  });
});
