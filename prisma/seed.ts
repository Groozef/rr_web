// Данные Royal Rose из меню (PDF Classic / Exclusive / VIP / Luxury) и правил ресторана.
// Перезапускать можно: заявки (Lead), события и справочник мероприятий не стираются.
// Демо остаётся только в занятости дат (Booking source='demo'), пока нет настоящей таблицы броней.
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

// Порядок = порядок подбора: первый зал, куда помещаются гости. Лаундж-бар без capacity в подборе не участвует.
const halls = [
  { id: 'ball', name: 'Ballroom', capacity: 228, note: '100–228 гостей' },
  { id: 'grand', name: 'Grand Ballroom', capacity: 700, note: '250–700 гостей' },
  { id: 'lounge', name: 'Lounge Bar', capacity: null, note: 'цокольный этаж' },
];

type Section = { title: string; lines: string[] };
const sets: { id: string; name: string; pricePerGuest: number; badge: string | null; description: string; details: Section[] }[] = [
  {
    id: 'classic', name: 'Classic', pricePerGuest: 24000, badge: null,
    description: 'Базовый банкетный тариф: закуски, ассорти, салаты, бешбармак и второе горячее, выпечка, чай.',
    details: [
      { title: 'Холодные закуски', lines: ['3 вида', 'по 2 позиции'] },
      { title: 'Мясное ассорти', lines: ['1 вид', '2 позиции'] },
      { title: 'Рыбное ассорти', lines: ['Слабосолёная сёмга', 'Эскалар'] },
      { title: 'Салаты', lines: ['3 рецепта', 'по 2 позиции'] },
      { title: 'Фруктовая ваза', lines: ['1 эффектная подача'] },
      { title: 'Ассорти к чаю', lines: ['Конфеты', '2 позиции'] },
      { title: 'Пирожные', lines: ['Коллекция авторских мини-десертов'] },
      { title: 'Выпечка', lines: ['Мини-самса', 'Мини-чебуреки'] },
      { title: 'Хлебная корзина', lines: ['2 позиции'] },
      { title: 'Баурсаки', lines: ['2 позиции'] },
      { title: 'Чайная карта', lines: ['Чёрный', 'Зелёный'] },
      { title: '1-е горячее блюдо / бешбармак', lines: ['Отборное мясо — 5 кг', 'Шеке — 1 шт'] },
      { title: '2-е горячее блюдо', lines: ['На выбор'] },
    ],
  },
  {
    id: 'exclusive', name: 'Exclusive', pricePerGuest: 30000, badge: null,
    description: 'Изысканные закуски, горячие закуски, премиум мясное ассорти, казы к бешбармаку.',
    details: [
      { title: 'Холодные закуски', lines: ['2 изысканных вида', '2 позиции'] },
      { title: 'Мясное ассорти', lines: ['1 премиум-набор', '2 позиции'] },
      { title: 'Рыбное ассорти', lines: ['Слабосолёная сёмга', 'Эскалар'] },
      { title: 'Горячие закуски', lines: ['Запечённая сёмга', 'Запечённая утка', '1 позиция'] },
      { title: 'Салаты', lines: ['3 рецепта', 'по 2 позиции'] },
      { title: 'Фруктовая ваза', lines: ['Эффектная подача', '1 позиция'] },
      { title: 'Ассорти к чаю', lines: ['Конфеты LUX', 'Тростниковый сахар', '2 позиции'] },
      { title: 'Пирожные', lines: ['Коллекция авторских мини-десертов'] },
      { title: 'Выпечка', lines: ['Мини-самса', 'Мини-чебуреки'] },
      { title: 'Хлебная корзина', lines: ['2 позиции'] },
      { title: 'Баурсаки', lines: ['2 позиции'] },
      { title: 'Чайная карта', lines: ['Чёрный', 'Зелёный'] },
      { title: '1-е горячее блюдо / бешбармак', lines: ['Отборное мясо — 6 кг', 'Шеке — 1 шт', 'Казы — 1 кг'] },
      { title: '2-е горячее блюдо', lines: ['На выбор'] },
    ],
  },
  {
    id: 'vip', name: 'VIP', pricePerGuest: 35000, badge: null,
    description: 'Горячие деликатесы, порционные пирожные, напитки без ограничений.',
    details: [
      { title: 'Холодные закуски', lines: ['3 изысканных вида', '2 позиции'] },
      { title: 'Мясное ассорти', lines: ['1 премиум-набор', '2 позиции'] },
      { title: 'Рыбное ассорти', lines: ['Слабосолёная сёмга', 'Эскалар'] },
      { title: 'Горячие деликатесы', lines: ['Запечённая утка', 'Запечённая сёмга', '1 позиция'] },
      { title: 'Салаты', lines: ['3 рецепта', 'по 2 позиции'] },
      { title: 'Фруктовая нарезка (LUX)', lines: ['1 эффектная подача'] },
      { title: 'Ассорти к чаю', lines: ['Конфеты LUX', 'Тростниковый сахар', '2 позиции'] },
      { title: 'Пирожные (порционно)', lines: ['На выбор: «Королевское», медовик с ягодами'] },
      { title: 'Выпечка', lines: ['Пульены', 'Мини-чебуреки'] },
      { title: 'Хлебная корзина', lines: ['2 вида'] },
      { title: 'Баурсаки с балкаймак', lines: ['2 позиции'] },
      { title: 'Чайная карта', lines: ['Чёрный', 'Зелёный', 'Ташкентский', 'С молоком'] },
      { title: '1-е горячее блюдо / бешбармак', lines: ['Отборное мясо — 6 кг', 'Шеке — 1 шт', 'Казы — 1 кг'] },
      { title: '2-е горячее блюдо', lines: ['Порционное', 'На выбор'] },
      { title: 'Напитки (без ограничений)', lines: ['Домашний компот', 'Фирменный лимонад', 'Coca-Cola', 'Минеральная вода'] },
      { title: 'Обслуживание', lines: ['12 персон', '1 стол'] },
    ],
  },
  {
    id: 'luxury', name: 'Luxury', pricePerGuest: 40000, badge: 'Personal Assistant',
    description: 'Всё для VIP-гостей: напитки без ограничений, десерт, два официанта на стол и сервис Personal Assistant.',
    details: [
      { title: 'Холодные закуски', lines: ['3 изысканных вида', 'по 2 позиции каждого'] },
      { title: 'Мясное ассорти', lines: ['1 премиальный набор', '2 позиции'] },
      { title: 'Рыбное ассорти', lines: ['Слабосолёная сёмга', 'Эскалар'] },
      { title: 'Горячие деликатесы', lines: ['Запечённая утка', 'Осётрина', '1 позиция'] },
      { title: 'Салаты', lines: ['3 авторских рецепта', 'по 2 позиции'] },
      { title: 'Фруктовая нарезка (LUX)', lines: ['Элегантная подача'] },
      { title: 'Ассорти к чаю', lines: ['Конфеты категории LUX', 'Тростниковый сахар', '2 позиции'] },
      { title: 'Пирожные (порционно)', lines: ['На выбор: манго-маракуйя, «Молочная девочка»'] },
      { title: 'Десерт', lines: ['На выбор: мороженое (порционное)'] },
      { title: 'Выпечка', lines: ['Пульены', 'Мини-чебуреки'] },
      { title: 'Хлебная корзина', lines: ['2 вида'] },
      { title: 'Баурсаки с балкаймак', lines: ['2 позиции'] },
      { title: 'Чайная карта', lines: ['Чёрный', 'Зелёный', 'Ташкентский', 'С молоком'] },
      { title: '1-е горячее блюдо / бешбармак', lines: ['Отборное мясо — 6 кг', 'Шеке — 2 шт', 'Казы — 1 кг'] },
      { title: '2-е горячее блюдо', lines: ['Порционная подача', 'Блюдо на выбор'] },
      { title: 'Напитки (без ограничений)', lines: ['Домашний компот', 'Фирменный лимонад', 'Coca-Cola', 'Минеральная вода', 'Borjomi'] },
      { title: 'Обслуживание', lines: ['12 гостей', '1 стол', 'Обслуживание двумя официантами'] },
      { title: 'LUXE-сервис «Personal Assistant»', lines: [
        'С 09:00 до 21:00 к вашим услугам личный помощник и личный водитель',
        'Индивидуальное сопровождение и забота на протяжении всего дня',
        'Организация встреч, трансфера и выполнение личных поручений',
        'Комфортные поездки на автомобиле представительского класса',
      ] },
    ],
  },
];

// Оборудование: цена зависит от зала (по меню). Торты на заказ и Decor Studio цены не имеют — это контакты, не позиции корзины.
const addons = [
  {
    id: 'equip', name: 'Свет, звук и кино-съёмка (2 камеры)', price: 350000,
    hallPrices: { ball: 350000, grand: 400000 },
  },
];

// Стартовые рекомендации: оборудование подходит ко всем мероприятиям
const picks: [string, string, string, number][] = events.map(([id]) => [id, 'addon', 'equip', 5]);

// Тестовая занятость на ~8 месяцев вперёд: выходные заняты чаще. Детерминированный генератор.
// Настоящие брони (source != 'demo') seed не трогает.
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
  for (const [sort, s] of sets.entries()) {
    await db.menuSet.create({ data: { id: s.id, name: s.name, pricePerGuest: s.pricePerGuest, badge: s.badge, description: s.description, details: s.details, sort } });
  }
  await db.addon.createMany({ data: addons.map((a, sort) => ({ ...a, sort })) });
  await db.eventPick.createMany({ data: picks.map(([eventId, itemType, itemId, weight]) => ({ eventId, itemType, itemId, weight })) });
  await db.booking.deleteMany({ where: { source: 'demo' } });
  await db.booking.createMany({ data: demoBookings(), skipDuplicates: true });
  console.log('Seed OK');
}

main().finally(() => db.$disconnect());
