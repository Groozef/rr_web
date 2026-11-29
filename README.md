# rr_web — лендинг Royal Rose

Next.js 15 (App Router) + TypeScript + PostgreSQL (Prisma). Монолит со слоями, готовыми к выносу в сервисы.

## Запуск

```bash
cp .env.example .env        # впишите NEXT_PUBLIC_WA_PHONE
npm install
npm run db:up               # Postgres в Docker, порт 5440
npm run db:migrate          # миграции
npm run db:seed             # ДЕМО-данные (меню, сеты, допы, рекомендации)
npm run dev
```

## Страницы

| Путь | Что |
|---|---|
| `/` | главная: мероприятия, сеты, залы, отзывы, FAQ |
| `/constructor` | конструктор тоя, 5 шагов, живой итог, рекомендации, заявка в WhatsApp, ссылка на расчёт |
| `/kyz-uzatu` | посадочная под рекламу |
| `/menu` | меню, добавление блюд к сету |

Параметры конструктора: `?event=kyz&set=s27&guests=350&date=2027-05-01&a=decor,zone&d=fish&step=4`.

## Структура

- `src/lib/` — чистая логика без зависимостей от сервера: `pricing.ts` (расчёт), `types.ts`, `contact.ts`
- `src/server/` — всё, что ходит в БД и наружу: `catalog.ts`, `recommendations.ts`, `leads.ts`, `integrations.ts`
- `src/app/api/` — тонкие HTTP-обёртки над `server/*`
- `src/components/Providers.tsx` — язык (RU/ҚАЗ), каталог, общее состояние расчёта (localStorage)
- `prisma/seed.ts` — демо-данные; **заменяется** на импорт из PDF меню / AmoCRM

## Рекомендации

`server/recommendations.ts`: скор = стартовый вес (`EventPick`) + 3 × число заявок этого мероприятия за 90 дней, где позицию выбрали. Каждая заявка (`Lead`) копит тренды. Алгоритм меняется внутри функции, API остаётся.

## Заглушки, которые ждут данных

- Фото блюд, залов, логотип; тексты отзывов, предоплаты, FAQ (`[в скобках]` на страницах)
- Цены и состав — демо из макета
- AmoCRM: `CrmClient` в `server/integrations.ts` (сейчас `NoopCrm`)
- Оплата: `PaymentProvider` + места под Visa / Mastercard / Kaspi / Halyk / БЦК (`PaymentMethods` в `components/Chrome.tsx`), кнопка оплаты отключена
- Казахский перевод: основные заголовки и кнопки; остальное показывается по-русски (`<T ru kk />`)
