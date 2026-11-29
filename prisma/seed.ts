// ДЕМО-ДАННЫЕ. Цены и состав — из макета, не настоящие.
// Когда придут PDF меню / данные из AmoCRM — заменяем содержимое этого файла (или пишем импорт),
// код приложения не меняется.
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

const events = [
  ['uilenu', 'Үйлену той', 'Үйлену той'],
  ['kyz', 'Қыз ұзату', 'Қыз ұзату'],
  ['sundet', 'Сүндет той', 'Сүндет той'],
  ['tusau', 'Тұсаукесер', 'Тұсаукесер'],
  ['jub', 'Юбилей', 'Мерейтой'],
  ['grad', 'Выпускной', 'Бітіру кеші'],
  ['corp', 'Корпоратив', 'Корпоратив'],
] as const;

// Залы по данным Instagram/2ГИС Royal Rose (сверить с заказчиком).
// Порядок = порядок подбора: первый, куда помещаются гости. Resto Bar без capacity — в подборе не участвует.
const halls = [
  { id: 'ball', name: 'Ball Room', capacity: 240, note: '100–240 гостей' },
  { id: 'grand', name: 'Grand BallRoom', capacity: 700, note: '250–700 гостей' },
  { id: 'garden', name: 'Elite Garden', capacity: 400, note: '250–400 гостей' },
  { id: 'resto', name: 'Resto Bar', capacity: null, note: 'до 120 гостей' },
];

const sets = [
  {
    id: 's22', name: 'Классика', pricePerGuest: 22000, badge: null,
    description: 'Холодные закуски, национальные блюда, салаты, горячее, десерт и чай.',
  },
  {
    id: 's27', name: 'Премиум', pricePerGuest: 27000, badge: 'выбирают чаще',
    description: 'Всё из Классики + рыбное ассорти, жая, стейк, авторский десерт.',
  },
];

const categories = [
  ['cold', 'Холодные закуски'], ['nat', 'Национальные'], ['salad', 'Салаты'],
  ['hot', 'Горячее'], ['dessert', 'Десерты и торты'], ['fruit', 'Фрукты'],
];

// id, категория, название, примечание, цена за стол, popular, входит в Премиум
const dishes: [string, string, string, string, number, boolean, boolean][] = [
  ['fish', 'cold', 'Рыбное ассорти', 'лосось, сельдь, скумбрия', 18000, true, true],
  ['cheese', 'cold', 'Сырная тарелка', '4 вида сыра, мёд, орехи', 12000, true, false],
  ['veg', 'cold', 'Овощная нарезка, доп.', 'на стол', 6000, false, false],
  ['kazy', 'nat', 'Казы-карта, доп.', 'на стол', 15000, true, false],
  ['zhaya', 'nat', 'Жая и сүр-ет', 'на стол', 20000, false, true],
  ['baursak', 'nat', 'Бауырсаки, доп.', 'на стол', 3000, false, false],
  ['sea', 'salad', 'Салат с морепродуктами', 'на стол', 14000, false, true],
  ['olivier', 'salad', 'Оливье', 'на стол', 8000, false, false],
  ['lamb', 'hot', 'Баранья нога', 'на стол', 35000, true, false],
  ['steak', 'hot', 'Стейк из говядины', 'на стол', 30000, false, true],
  ['fishhot', 'hot', 'Сёмга на гриле', 'на стол', 28000, false, false],
  ['cake', 'dessert', 'Торт праздничный', '1 кг, на заказ', 12000, true, false],
  ['dessert', 'dessert', 'Авторский десерт', 'на стол', 10000, false, true],
  ['fruits', 'fruit', 'Фруктовая тарелка, доп.', 'на стол', 9000, false, false],
];

const addons: [string, string, number][] = [
  ['decor', 'Декор и цветы', 450000],
  ['zone', 'Фотозона', 150000],
  ['photo', 'Фото и видео', 300000],
  ['show', 'Шоу-программа', 400000],
  ['host', 'Ведущий и DJ', 350000],
  ['cake', 'Торт', 120000],
  ['kids', 'Детская анимация', 100000],
];

// Стартовые рекомендации по мероприятиям (потом их «перебивает» реальная статистика заявок)
const picks: Record<string, [string, string][]> = {
  uilenu: [['addon', 'show'], ['addon', 'photo'], ['dish', 'lamb']],
  kyz: [['addon', 'decor'], ['addon', 'zone'], ['dish', 'fish']],
  sundet: [['addon', 'kids'], ['addon', 'cake'], ['dish', 'fruits']],
  tusau: [['addon', 'cake'], ['addon', 'kids'], ['dish', 'fruits']],
  jub: [['addon', 'host'], ['addon', 'photo'], ['dish', 'cheese']],
  grad: [['addon', 'host'], ['addon', 'show'], ['dish', 'cheese']],
  corp: [['addon', 'host'], ['addon', 'show'], ['dish', 'steak']],
};

// Тестовая занятость на ~8 месяцев вперёд: выходные заняты чаще. Детерминированный генератор,
// чтобы демо выглядело одинаково. Настоящие брони (source != 'demo') seed не трогает.
function demoBookings() {
  let s = 20261129;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bookable = halls.filter((h) => h.capacity);
  const out: { date: Date; hallId: string; status: string; source: string }[] = [];
  const today = new Date();
  for (let i = 1; i <= 240; i++) {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i));
    const dow = date.getUTCDay(); // 0 вс, 5 пт, 6 сб
    const p = dow === 6 || dow === 5 ? 0.78 : dow === 0 ? 0.5 : 0.12;
    for (const h of bookable) {
      if (rnd() < p) out.push({ date, hallId: h.id, status: rnd() < 0.2 ? 'hold' : 'booked', source: 'demo' });
    }
  }
  return out;
}

async function main() {
  // Заявки (Lead) и справочник мероприятий НЕ трогаем: seed можно перезапускать без потери данных.
  await db.eventPick.deleteMany();
  await db.setDish.deleteMany();
  await db.dish.deleteMany();
  await db.dishCategory.deleteMany();
  await db.menuSet.deleteMany();
  await db.addon.deleteMany();
  await db.hall.deleteMany();

  for (const [i, [id, name, nameKk]] of events.entries()) {
    await db.eventType.upsert({ where: { id }, update: { name, nameKk, sort: i }, create: { id, name, nameKk, sort: i } });
  }
  await db.hall.createMany({ data: halls.map((h, sort) => ({ ...h, sort })) });
  await db.menuSet.createMany({ data: sets.map((s, sort) => ({ ...s, sort })) });
  await db.dishCategory.createMany({
    data: categories.map(([id, name], sort) => ({ id, name, sort })),
  });
  await db.dish.createMany({
    data: dishes.map(([id, categoryId, name, note, pricePerTable, popular]) => ({
      id, categoryId, name, note, pricePerTable, popular,
    })),
  });
  await db.setDish.createMany({
    data: dishes.filter((d) => d[6]).map((d) => ({ setId: 's27', dishId: d[0] })),
  });
  await db.addon.createMany({
    data: addons.map(([id, name, price], sort) => ({ id, name, price, sort })),
  });
  await db.booking.deleteMany({ where: { source: 'demo' } });
  await db.booking.createMany({ data: demoBookings(), skipDuplicates: true });
  await db.eventPick.createMany({
    data: Object.entries(picks).flatMap(([eventId, list]) =>
      list.map(([itemType, itemId], i) => ({ eventId, itemType, itemId, weight: 10 - i })),
    ),
  });
  console.log('Seed OK');
}

main().finally(() => db.$disconnect());
