// Данные Royal Rose из меню (PDF Classic / Exclusive / VIP / Luxury) и правил ресторана.
// Перезапускать можно: заявки (Lead), события и справочник мероприятий не стираются.
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const db = new PrismaClient();

const events = [
  ['uilenu', 'Үйлену той', 'Үйлену той'],
  ['kyz', 'Қыз ұзату', 'Қыз ұзату'],
  ['sundet', 'Сүндет той', 'Сүндет той'],
  ['tusau', 'Тұсаукесер', 'Тұсаукесер'],
  ['jub', 'Юбилей', 'Мерейтой'],
  ['grad', 'Выпускной', 'Бітіру кеші'],
  ['bday', 'День рождения', 'Туған күн'],
  ['nikah', 'Никах', 'Неке қию'],
  ['corp', 'Корпоратив', 'Корпоратив'],
  ['banquet', 'Банкет', 'Банкет'],
  ['other', 'Другое', 'Басқа'],
] as const;

// Порядок = порядок подбора: первый зал, куда помещаются гости. Лаундж-бар без capacity в подборе не участвует.
const halls = [
  { id: 'ball', name: 'Малый зал', capacity: 228, note: '100–228 гостей' },
  { id: 'grand', name: 'Большой зал', capacity: 700, note: '250–700 гостей' },
  { id: 'lounge', name: 'Лаундж бар', capacity: null, note: 'цокольный этаж' },
];

type Section = { title: string; lines: string[]; pick?: number; options?: string[]; other?: boolean };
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

// Выбор внутри тарифа (входит в цену). Названия блюд взяты из выгрузки банкетной кухни ресторана (файл «Блюда.xlsx»,
// раздел «Тойхана кухня»): только названия, без служебных пометок, цен и себестоимости. Состав по тарифам ресторан уточнит:
// пока все тарифы предлагают один и тот же набор в своём разделе. Правка списка = правка массива ниже и запуск seed.
const COLD = [
  'Ассорти спринг-роллов', 'Запечённый баклажан с сыром', 'Закуска «Бенефорте»', 'Свёкла с сыром моцарелла', 'Капрезе',
  'Овощная нарезка «Арзу»', 'Овощная нарезка с квашеной капустой', 'Овощная нарезка', 'Рисовые шарики с соусом манго',
  'Рулет из баклажанов', 'Рулет из кабачков', 'Рыбное ассорти с лангустинами', 'Сырное плато', 'Сырные мешочки',
  'Запечённая тыква', 'Тыква со страчателлой', 'Харумаки с сёмгой', 'Харумаки с курицей', 'Закуска «Royal fish»',
  'Руккола с норвежским лососем',
];
const SALADS = [
  'Ачичук', 'Мужской каприз', 'Рикотта со свёклой', 'Азия с курицей', 'Белла', 'Волдовский с креветками', 'Греческий', 'Гурман',
  'Итальянский с креветками', 'Панцанелла', 'Роял Роуз', 'Троя', 'Шанхай', 'Винегрет «Ауыз ашар»', 'Витаминный', 'Капустный',
  'Оливье', 'С авокадо и лососем', 'С бураттой', 'С грушей и свёклой', 'С инжиром', 'С козьим сыром', 'С рукколой и креветками',
  'Руккола с жареным сыром', 'С сёмгой', 'С тыквой и моцареллой', 'С уткой', 'С хрустящими баклажанами', 'Свекольный с фетой',
  'Со сладким сыром', 'Тайский с кониной', 'Цезарь с курицей',
];
const SECOND = [
  'Бараний окорок', 'BBQ «Симфония»', 'Куырдак в тесте', 'Медальоны с овощами', 'Микс «Рандеву»', 'Пангасиус', 'Плов',
  'Стейк из сёмги', 'Жареный сазан кусковой', 'Сёмга с рисом', 'Судак со спаржей', 'Запечённая утка', 'Хуго Босс', 'Запечённые шампиньоны',
];
const FRUIT = ['Фруктовая ваза без ананаса', 'Ягодная ваза (инжир, персик, ежевика, клубника)', 'Фрукты с мини-грушей', 'Фрукты «Экзотика»', 'Фруктовая нарезка'];
type Choice = { pick?: number; options?: string[]; other?: boolean };
const common = (cold: number): Record<string, Choice> => ({
  'Холодные закуски': { pick: cold, options: COLD },
  'Мясное ассорти': { pick: 1 },
  'Салаты': { pick: 3, options: SALADS },
  '2-е горячее блюдо': { pick: 1, options: SECOND, other: true },
});
const CHOICES: Record<string, Record<string, Choice>> = {
  classic: { ...common(3), 'Фруктовая ваза': { pick: 1, options: FRUIT } },
  exclusive: {
    ...common(2),
    'Горячие закуски': { pick: 1, options: ['Запечённая сёмга', 'Запечённая утка'] },
    'Фруктовая ваза': { pick: 1, options: FRUIT },
  },
  vip: {
    ...common(3),
    'Горячие деликатесы': { pick: 1, options: ['Запечённая утка', 'Запечённая сёмга'] },
    'Пирожные (порционно)': { pick: 1, options: ['«Королевское»', 'Медовик с ягодами'] },
    'Фруктовая нарезка (LUX)': { pick: 1, options: FRUIT },
  },
  luxury: {
    ...common(3),
    'Горячие деликатесы': { pick: 1, options: ['Запечённая утка', 'Осётрина'] },
    'Пирожные (порционно)': { pick: 1, options: ['Манго-маракуйя', '«Молочная девочка»'] },
    'Фруктовая нарезка (LUX)': { pick: 1, options: FRUIT },
  },
};
const withChoices = (setId: string, details: Section[]): Section[] => details.map((d) => ({ ...d, ...(CHOICES[setId]?.[d.title] ?? {}) }));

// Оборудование: цена зависит от зала (по меню). Торты на заказ и Decor Studio цены не имеют — это контакты, не позиции корзины.
const addons = [
  {
    id: 'equip', name: 'Свет, звук и кино-съёмка (2 камеры)', price: 350000,
    hallPrices: { ball: 350000, grand: 400000 },
  },
];

// Стартовые рекомендации: оборудование подходит ко всем мероприятиям
const picks: [string, string, string, number][] = events.map(([id]) => [id, 'addon', 'equip', 5]);

type RestoFile = { section: string; groups: { name: string; items: [string, number, string][] }[] }[];

/** Меню рестобара из prisma/resto-menu.json (выгрузка POS: только названия, цены, единицы). */
async function seedResto() {
  const data = JSON.parse(readFileSync(join(__dirname, 'resto-menu.json'), 'utf8')) as RestoFile;
  await db.menuItem.deleteMany();
  await db.menuGroup.deleteMany();
  let g = 0;
  for (const s of data) {
    for (const grp of s.groups) {
      const id = `${s.section}-${g}`;
      await db.menuGroup.create({ data: { id, section: s.section, name: grp.name, sort: g } });
      await db.menuItem.createMany({ data: grp.items.map(([name, price, unit], i) => ({ id: `${id}-${i}`, groupId: id, name, price, unit, sort: i })) });
      g++;
    }
  }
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
    await db.menuSet.create({ data: { id: s.id, name: s.name, pricePerGuest: s.pricePerGuest, badge: s.badge, description: s.description, details: withChoices(s.id, s.details), sort } });
  }
  await db.addon.createMany({ data: addons.map((a, sort) => ({ ...a, sort })) });
  await db.eventPick.createMany({ data: picks.map(([eventId, itemType, itemId, weight]) => ({ eventId, itemType, itemId, weight })) });
  await seedResto();
  console.log('Seed OK');
}

main().finally(() => db.$disconnect());
