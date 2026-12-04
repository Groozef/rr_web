import { describe, expect, it } from 'vitest';
import { buildPhone, cleanVia, countryById, formatLocal, isComplete, localDigits } from './phone';

const kz = countryById('kz');
describe('телефон', () => {
  it('первая набранная цифра сразу становится частью номера после +7', () => {
    expect(localDigits(kz, '7')).toBe('7');
    expect(localDigits(kz, '8')).toBe('');
    expect(localDigits(kz, '777')).toBe('777');
  });
  it('вставка +7 778 246 11 80, 8 778… и 778… даёт один и тот же номер', () => {
    for (const s of ['+7 778 246 11 80', '8 778 246 11 80', '87782461180', '77782461180', '7782461180']) expect(localDigits(kz, s)).toBe('7782461180');
  });
  it('маска и сборка значения', () => {
    expect(formatLocal(kz, '7782461180')).toBe('778 246 11 80');
    expect(formatLocal(kz, '778')).toBe('778');
    expect(buildPhone(kz, '7782461180')).toBe('+77782461180');
    expect(isComplete(kz, '778246118')).toBe(false);
  });
  it('другая страна: Узбекистан', () => {
    const uz = countryById('uz');
    expect(localDigits(uz, '+998 90 123 45 67')).toBe('901234567');
    expect(buildPhone(uz, '901234567')).toBe('+998901234567');
  });
  it('способы связи: только из списка, без дублей', () => {
    expect(cleanVia(['whatsapp', 'x', 'telegram', 'whatsapp'])).toBe('whatsapp,telegram');
    expect(cleanVia('call,viber')).toBe('call,viber');
    expect(cleanVia(5)).toBe('');
  });
});
