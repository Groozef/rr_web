import { describe, expect, it } from 'vitest';
import { cleanPicks, pickSections, picksSummary } from './picks';
import type { SetDTO } from './types';

const set: SetDTO = {
  id: 'vip', name: 'VIP', pricePerGuest: 35000, description: '', badge: null, dishIds: [],
  sections: [
    { title: 'Горячие деликатесы', lines: [], pick: 1, options: ['Запечённая утка', 'Запечённая сёмга'] },
    { title: '2-е горячее блюдо', lines: [], pick: 1, other: true },
    { title: 'Салаты', lines: [], pick: 3 },
    { title: 'Хлебная корзина', lines: ['2 вида'] },
  ],
};

describe('выбор блюд в тарифе', () => {
  it('разделы с выбором — только с pick или other', () => {
    expect(pickSections(set).map((s) => s.title)).toEqual(['Горячие деликатесы', '2-е горячее блюдо', 'Салаты']);
  });
  it('чужие разделы и варианты отбрасываются, лишнее сверх pick режется', () => {
    const r = cleanPicks(set, { picks: { 'Горячие деликатесы': ['Запечённая утка', 'Запечённая сёмга', 'Выдумка'], 'Хлебная корзина': ['x'], Салаты: ['a'] } });
    expect(r.picks).toEqual({ 'Горячие деликатесы': ['Запечённая утка'] });
  });
  it('своё блюдо только там, где other; теги вычищаются', () => {
    const r = cleanPicks(set, { custom: { '2-е горячее блюдо': ' <b>Бешбармак</b> ', 'Горячие деликатесы': 'нельзя: есть варианты' }, notes: 'без  острого' });
    expect(r.custom).toEqual({ '2-е горячее блюдо': 'Бешбармак' });
    expect(r.notes).toBe('без острого');
  });
  it('мусор на входе не ломает', () => {
    expect(cleanPicks(set, { picks: 5, custom: [], notes: {} })).toEqual({ picks: {}, custom: {}, notes: '' });
  });
  it('сводка', () => {
    expect(picksSummary(set, { picks: { 'Горячие деликатесы': ['Запечённая утка'] }, notes: 'ok' })).toEqual(['Горячие деликатесы: Запечённая утка', 'Пожелания: ok']);
  });
});
