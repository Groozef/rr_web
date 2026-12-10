// Мини-каталог для тестов (не продакшен-данные). Структура повторяет реальную: залы, тарифы меню, оборудование с ценой по залу.
import type { Catalog } from './types';

export const catalog: Catalog = {
  events: [
    { id: 'kyz', name: 'Қыз ұзату', nameKk: 'Қыз ұзату' },
    { id: 'jub', name: 'Юбилей', nameKk: 'Мерейтой' },
  ],
  halls: [
    { id: 'ball', name: 'Малый зал', capacity: 228, note: null, imageUrl: null },
    { id: 'grand', name: 'Большой зал', capacity: 700, note: null, imageUrl: null },
    { id: 'lounge', name: 'Лаундж бар', capacity: null, note: null, imageUrl: null },
  ],
  sets: [
    { id: 'classic', name: 'Classic', pricePerGuest: 24000, description: '', badge: null, dishIds: [], sections: [{ title: 'Салаты', lines: ['3 рецепта'] }] },
    { id: 'exclusive', name: 'Exclusive', pricePerGuest: 30000, description: '', badge: null, dishIds: [], sections: [] },
    { id: 'vip', name: 'VIP', pricePerGuest: 35000, description: '', badge: null, dishIds: ['fish'], sections: [] },
  ],
  categories: [{ id: 'cold', name: 'Холодные' }],
  // в реальном каталоге блюд à la carte нет; в тестах оставлены, чтобы проверять общую логику позиций
  dishes: [
    { id: 'fish', categoryId: 'cold', name: 'Рыбное ассорти', note: '', pricePerTable: 18000, popular: true },
    { id: 'lamb', categoryId: 'cold', name: 'Баранья нога', note: '', pricePerTable: 35000, popular: true },
  ],
  addons: [
    { id: 'equip', name: 'Свет, звук и кино-съёмка', price: 350000, hallPrices: { ball: 350000, grand: 400000 } },
    { id: 'zone', name: 'Фотозона', price: 150000 },
  ],
};
