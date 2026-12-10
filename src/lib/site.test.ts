import { describe, expect, it } from 'vitest';
import { SITE_DEFAULTS, mergeSettings, parseSiteEdit, phoneDigits, waLinkFor } from './site';

describe('настройки сайта', () => {
  it('сохранённое значение перекрывает умолчание, пустое не затирает', () => {
    const m = mergeSettings([{ key: 'address', value: 'Новый адрес' }, { key: 'hours', value: '' }, { key: 'junk', value: 'x' }]);
    expect(m.address).toBe('Новый адрес');
    expect(m.hours).toBe(SITE_DEFAULTS.hours);
    expect((m as Record<string, string>).junk).toBeUndefined();
  });

  it('логотип можно очистить: пустое значение возвращает стандартный', () => {
    expect(mergeSettings([{ key: 'logoUrl', value: '' }]).logoUrl).toBe('');
  });

  it('ссылка WhatsApp собирается из номера', () => {
    expect(phoneDigits('+7 778 553 60 60')).toBe('77785536060');
    expect(waLinkFor('+7 778 553 60 60', 'Привет')).toBe('https://wa.me/77785536060?text=%D0%9F%D1%80%D0%B8%D0%B2%D0%B5%D1%82');
    expect(waLinkFor('')).toBe('https://wa.me/');
  });

  it('телефон проверяется по числу цифр', () => {
    expect('error' in parseSiteEdit({ whatsappPhone: '123' })).toBe(true);
    const ok = parseSiteEdit({ whatsappPhone: '+7 777 123 45 67' });
    expect('values' in ok && ok.values.whatsappPhone).toBe('+7 777 123 45 67');
  });

  it('ссылки только https, javascript: и http отвергаются', () => {
    expect('error' in parseSiteEdit({ instagram: 'javascript:alert(1)' })).toBe(true);
    expect('error' in parseSiteEdit({ instagram: 'http://instagram.com/x' })).toBe(true);
    const ok = parseSiteEdit({ instagram: 'https://www.instagram.com/royalrose_ballroom' });
    expect('values' in ok && ok.values.instagram).toBe('https://www.instagram.com/royalrose_ballroom');
  });

  it('логотип принимается только как наша ссылка на изображение', () => {
    expect('error' in parseSiteEdit({ logoUrl: 'https://evil.example/x.png' })).toBe(true);
    expect('values' in parseSiteEdit({ logoUrl: '/api/img/cm1abcdefghijk123' })).toBe(true);
    expect('values' in parseSiteEdit({ logoUrl: '' })).toBe(true);
  });

  it('e-mail: проверяется формат, пустой разрешён (не показывать)', () => {
    expect('error' in parseSiteEdit({ email: 'без собаки' })).toBe(true);
    expect('error' in parseSiteEdit({ email: 'a@b' })).toBe(true);
    const ok = parseSiteEdit({ email: 'info@royalrose.kz' });
    expect('values' in ok && ok.values.email).toBe('info@royalrose.kz');
    expect('values' in parseSiteEdit({ email: '' })).toBe(true);
    expect(mergeSettings([{ key: 'email', value: 'info@royalrose.kz' }]).email).toBe('info@royalrose.kz');
  });

  it('неизвестные поля игнорируются, пустой запрос отвергается', () => {
    expect('error' in parseSiteEdit({ hack: 'x' })).toBe(true);
    expect('error' in parseSiteEdit(null)).toBe(true);
  });
});

describe('formatKzPhone', () => {
  it('маска +7 777 123 45 67 из любого ввода', async () => {
    const { formatKzPhone } = await import('./site');
    expect(formatKzPhone('')).toBe('');
    expect(formatKzPhone('77785536060')).toBe('+7 778 553 60 60');
    expect(formatKzPhone('8 (777) 123-45-67')).toBe('+7 777 123 45 67');
    expect(formatKzPhone('+7 775')).toBe('+7 775');
    expect(formatKzPhone('7777123456789')).toBe('+7 777 123 45 67');
  });
});
