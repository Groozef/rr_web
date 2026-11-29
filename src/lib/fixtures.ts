// Мини-каталог для тестов (не продакшен-данные).
import type { Catalog } from './types';

export const catalog: Catalog = {
  events: [
    { id: 'kyz', name: 'Қыз ұзату', nameKk: 'Қыз ұзату' },
    { id: 'jub', name: 'Юбилей', nameKk: 'Мерейтой' },
  ],
  halls: [
    { id: 'ball', name: 'Ball Room', capacity: 240, note: null },
    { id: 'grand', name: 'Grand BallRoom', capacity: 700, note: null },
    { id: 'garden', name: 'Elite Garden', capacity: 400, note: null },
    { id: 'resto', name: 'Resto Bar', capacity: null, note: null },
  ],
  sets: [
    { id: 's22', name: 'Классика', pricePerGuest: 22000, description: '', badge: null, dishIds: [] },
    { id: 's27', name: 'Премиум', pricePerGuest: 27000, description: '', badge: null, dishIds: ['fish'] },
  ],
  categories: [{ id: 'cold', name: 'Холодные' }],
  dishes: [
    { id: 'fish', categoryId: 'cold', name: 'Рыбное ассорти', note: '', pricePerTable: 18000, popular: true },
    { id: 'lamb', categoryId: 'cold', name: 'Баранья нога', note: '', pricePerTable: 35000, popular: true },
    { id: 'cheese', categoryId: 'cold', name: 'Сырная тарелка', note: '', pricePerTable: 12000, popular: false },
  ],
  addons: [
    { id: 'decor', name: 'Декор', price: 450000 },
    { id: 'zone', name: 'Фотозона', price: 150000 },
  ],
};
