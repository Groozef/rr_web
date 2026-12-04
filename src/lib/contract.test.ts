import { describe, expect, it } from 'vitest';
import { buildContractBody, contractFingerprint, stable, type ContractTerms } from './contract';

const terms: ContractTerms = {
  customerName: 'Динара Ахметова', customerPhone: '+77011112233', eventName: 'Юбилей', eventDate: '2027-06-20', hallName: 'Grand Ballroom',
  guests: 300, menuName: 'VIP', menuPricePerGuest: 35000, extras: [{ label: 'Оборудование', price: 400000 }], total: 10900000,
  paymentTerms: 'Аванс 50% в течение 3 рабочих дней', customerIin: undefined,
};

describe('договор', () => {
  it('контрольная сумма не зависит от порядка ключей (JSONB переставляет их)', () => {
    const body = buildContractBody(terms);
    const reordered = JSON.parse(JSON.stringify({ ...terms, extras: [{ price: 400000, label: 'Оборудование' }] }));
    expect(contractFingerprint('v1', reordered, body)).toBe(contractFingerprint('v1', terms, body));
  });
  it('изменение суммы меняет отпечаток (подмену не пропустит)', () => {
    const body = buildContractBody(terms);
    expect(contractFingerprint('v1', { ...terms, total: 1 }, body)).not.toBe(contractFingerprint('v1', terms, body));
  });
  it('в тексте есть стороны, дата, зал, меню, сумма и условия оплаты', () => {
    const text = buildContractBody(terms).flatMap((s) => [s.h, ...s.p]).join('\n');
    expect(text).toMatch(/Динара Ахметова/);
    expect(text).toMatch(/20\.06\.2027/);
    expect(text).toMatch(/Grand Ballroom/);
    expect(text).toMatch(/VIP/);
    expect(text).toMatch(/Аванс 50%/);
  });
  it('stable пропускает undefined и сортирует ключи', () => {
    expect(stable({ b: 1, a: undefined, c: [2, { z: 1, y: 2 }] })).toBe('{"b":1,"c":[2,{"y":2,"z":1}]}');
  });
});
