import { describe, expect, it } from 'vitest';
import { parseStaffAction } from './staff';

describe('сотрудники в боте: разбор запросов', () => {
  it('запрос доступа: имя очищается от разметки и пробелов', () => {
    expect(parseStaffAction({ action: 'request', telegramId: 123456789, name: '  Айгерим   <b>Н</b>\n' })).toEqual({ action: 'request', telegramId: '123456789', name: 'Айгерим b Н /b' });
    expect('error' in parseStaffAction({ action: 'request', telegramId: '123456789', name: '   ' })).toBe(true);
  });
  it('роль только из списка, ID только цифрами нужной длины', () => {
    expect(parseStaffAction({ action: 'grant', telegramId: '123456789', role: 'smm' })).toEqual({ action: 'grant', telegramId: '123456789', role: 'smm' });
    expect('error' in parseStaffAction({ action: 'grant', telegramId: '123456789', role: 'owner' })).toBe(true);
    for (const id of ['', '12', 'abc12345', '1234567890123456', '12345; drop']) {
      expect('error' in parseStaffAction({ action: 'get', telegramId: id })).toBe(true);
    }
  });
  it('список не требует ID, неизвестное действие и мусор отвергаются', () => {
    expect(parseStaffAction({ action: 'list' })).toEqual({ action: 'list' });
    expect('error' in parseStaffAction({ action: 'delete', telegramId: '123456789' })).toBe(true);
    expect('error' in parseStaffAction(null)).toBe(true);
  });
});
