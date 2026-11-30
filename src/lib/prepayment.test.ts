import { describe, expect, it } from 'vitest';
import { prepaymentAmount } from './prepayment';

describe('предоплата', () => {
  it('10% от итога с округлением вверх до 1000 ₸', () => {
    expect(prepaymentAmount(7_700_000)).toBe(770_000);
    expect(prepaymentAmount(7_723_456)).toBe(773_000);
  });
  it('не больше итога и не отрицательная', () => {
    expect(prepaymentAmount(0)).toBe(0);
    expect(prepaymentAmount(500)).toBe(1000 > 500 ? 500 : 1000);
  });
});
