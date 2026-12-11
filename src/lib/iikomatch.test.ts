import { describe, expect, it } from 'vitest';
import { matchPaid, phoneKey10, type IikoOrder, type LeadRef } from './iikomatch';

const lead = (over: Partial<LeadRef> = {}): LeadRef => ({ id: 'l1', phone: '+7 701 123-45-67', crmId: '555', name: 'Айгерим', eventDate: '2026-12-10', ...over });
const order = (over: Partial<IikoOrder> = {}): IikoOrder => ({ id: 'o1', phone: '87011234567', date: '2026-12-10', guests: 120, sum: 2_400_000, ...over });

describe('сопоставление iiko и заявок', () => {
  it('телефон приводится к последним 10 цифрам', () => {
    expect(phoneKey10('+7 (701) 123-45-67')).toBe('7011234567');
    expect(phoneKey10('87011234567')).toBe('7011234567');
  });
  it('совпал телефон и дата рядом: сопоставили', () => {
    const m = matchPaid([order()], [lead()]);
    expect(m).toHaveLength(1);
    expect(m[0].lead.id).toBe('l1');
  });
  it('тот же клиент, но другая дата банкета: не сопоставляем', () => {
    expect(matchPaid([order({ date: '2026-11-01' })], [lead()])).toHaveLength(0);
  });
  it('даты банкета у заявки нет: хватает телефона', () => {
    expect(matchPaid([order({ date: '2026-12-20' })], [lead({ eventDate: null })])).toHaveLength(1);
  });
  it('чужой телефон и нулевая сумма пропускаются', () => {
    expect(matchPaid([order({ phone: '87779998877' })], [lead()])).toHaveLength(0);
    expect(matchPaid([order({ sum: 0 })], [lead()])).toHaveLength(0);
  });
});
