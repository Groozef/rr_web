import { describe, expect, it } from 'vitest';
import { cleanName, normalizePhone } from './antispam';

describe('проверка полей заявки', () => {
  it('телефоны приводятся к +7…', () => {
    expect(normalizePhone('+7 701 555 44 33')).toBe('+77015554433');
    expect(normalizePhone('8 701 555 44 33')).toBe('+77015554433');
    expect(normalizePhone('701 555 44 33')).toBe('+77015554433');
  });
  it('мусорные номера отклоняются', () => {
    for (const bad of ['', '123', '+7 777 777 77 77', '1234567890', '00000000000', 'abc', null]) expect(normalizePhone(bad as never)).toBeNull();
  });
  it('имена: буквы, пробелы и дефис проходят', () => {
    expect(cleanName('  Айгерим   Тестова ')).toBe('Айгерим Тестова');
    expect(cleanName("Анна-Мария О'Нил")).toBe("Анна-Мария О'Нил");
  });
  it('имена со ссылками, тегами, цифрами и слишком короткие отклоняются', () => {
    for (const bad of ['http://spam.com', 'a@b.c', '<script>', 'Иван 123', 'А', 'x'.repeat(61), '']) expect(cleanName(bad)).toBeNull();
  });
});
