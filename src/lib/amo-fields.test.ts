import { describe, expect, it } from 'vitest';
import { AMO_FIELD, dateToUnix, dealFields, phoneKey } from './amo-fields';

const byId = (f: ReturnType<typeof dealFields>, id: number) => f.custom_fields_values.find((x) => x.field_id === id)?.values[0];

describe('поля сделки amoCRM', () => {
  it('известный тип, зал и источник уходят значениями-справочника; гости и меню как есть', () => {
    const f = dealFields({ event: 'Юбилей', guests: 120, hall: 'Большой зал', set: 'VIP' });
    expect(byId(f, AMO_FIELD.event)).toEqual({ enum_id: 1121609 });
    expect(byId(f, AMO_FIELD.hall)).toEqual({ enum_id: 115649 });
    expect(byId(f, AMO_FIELD.source)).toEqual({ enum_id: 1121617 });
    expect(byId(f, AMO_FIELD.guests)).toEqual({ value: 120 });
    expect(byId(f, AMO_FIELD.set)).toEqual({ value: 'VIP' });
    expect(byId(f, AMO_FIELD.dialog)).toEqual({ enum_id: 1121771 });
  });
  it('неизвестное мероприятие становится «Другое», зал без соответствия в CRM пропускается', () => {
    const f = dealFields({ event: 'Никах', guests: 40, hall: 'Лаундж бар' });
    expect(byId(f, AMO_FIELD.event)).toEqual({ enum_id: 1121641 });
    expect(byId(f, AMO_FIELD.hall)).toBeUndefined();
  });
  it('крупный лид: от 250 гостей ставится тег', () => {
    expect(dealFields({ event: 'Юбилей', guests: 250 }).tags).toEqual([{ name: 'Крупный' }]);
    expect(dealFields({ event: 'Юбилей', guests: 249 }).tags).toEqual([]);
  });
  it('дата переводится в секунды, мусор пропускается', () => {
    expect(dateToUnix('2027-06-20')).toBe(Date.UTC(2027, 5, 20, 12) / 1000);
    expect(dateToUnix('20.06.2027')).toBeNull();
    expect(byId(dealFields({ event: 'Юбилей', guests: 10, date: '2027-06-20' }), AMO_FIELD.date)).toEqual({ value: Date.UTC(2027, 5, 20, 12) / 1000 });
    expect(byId(dealFields({ event: 'Юбилей', guests: 10, date: 'завтра' }), AMO_FIELD.date)).toBeUndefined();
  });
  it('ключ телефона: +7 и 8 дают один и тот же', () => {
    expect(phoneKey('+7 (701) 555-01-88')).toBe(phoneKey('87015550188'));
  });
});
