import { describe, expect, it } from 'vitest';
import { parsePayment, payMethodLabel } from './payment';

describe('предоплата', () => {
  it('принимает сумму с пробелами и способ', () => {
    expect(parsePayment({ amount: '1 500 000', method: 'kaspi' })).toEqual({ data: { amount: 1500000, method: 'kaspi', note: null, receiptUrl: null } });
  });
  it('отклоняет малую сумму, неизвестный способ и чужую ссылку на чек', () => {
    expect('error' in parsePayment({ amount: 500, method: 'cash' })).toBe(true);
    expect('error' in parsePayment({ amount: 100000, method: 'bitcoin' })).toBe(true);
    expect('error' in parsePayment({ amount: 100000, method: 'cash', receiptUrl: 'https://evil.example/x.png' })).toBe(true);
  });
  it('подписи способов', () => {
    expect(payMethodLabel('terminal')).toBe('Касса / терминал');
  });
});
