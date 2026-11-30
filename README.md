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
| `/calc` | оформление: сводка корзины (редактируемая), допы, календарь дат, имя и телефон, заявка в WhatsApp / «Забронировать», ссылка на расчёт |
| `/kyz-uzatu` | посадочная под рекламу |
| `/menu` | меню, добавление блюд к сету |

Корзина «Ваш той» общая для всех страниц и живёт в URL: `?event=kyz&guests=350&set=s27&dish=fish,lamb&add=decor&date=2027-05-01&hall=grand`. Ссылку можно отправить паре. Режим презентации для менеджера: `?mode=present`.

## Корзина «Ваш той»

- `src/modules/configurator/` — общее состояние (`store.tsx`: localStorage + URL), панель (`CartPanel`), раскладка с липкой панелью (`Shell`), мобильная плашка и шторка (`MobileCart`), сериализация ссылки, лог событий.
- `src/modules/recommendations/` — правила v1 (`rules.ts`, чистая функция) и хук. Веса позиций приходят из БД (`/api/recommendations`), события показа/клика/удаления пишутся в `EventLog` (`/api/events`).
- Итог считает один модуль `lib/pricing.ts`; на сервере пересчитывается при сохранении заявки.

## Тесты

`npm test` (Vitest): расчёт итога, подбор зала, сериализация ссылки, правила рекомендаций.

## Предоплата (онлайн-оплата)

Выключена по умолчанию. Заготовка: `server/payments.ts` (интерфейс `PaymentProvider`, демо-провайдер, `settlePayment`), таблица `Payment`, маршруты `/api/payments` (создать), `/api/payments/webhook` (уведомление банка), страницы `/pay/demo` и `/pay/result`.

- Демо: `PAYMENTS_PROVIDER=demo` и `NEXT_PUBLIC_PAYMENTS_ENABLED=1`. Платёж paid → заявка `prepaid` → дата в календаре становится `booked`.
- Боевой банк/агрегатор: новый класс `implements PaymentProvider` (создание платежа + проверка подписи уведомления), выбирается в `getProvider()`.
- Размер предоплаты (`CONFIG.prepayment`, сейчас временно 10%) и реквизиты для оферты (`CONFIG.legal`) уточняются у заказчика.
- Документы-шаблоны `/legal/offer|privacy|refund` лежат в `lib/legal.ts`, помечены как черновик, перед публикацией проверить юристу.

## Структура

- `src/lib/` — чистая логика без зависимостей от сервера: `pricing.ts` (расчёт), `types.ts`, `contact.ts`
- `src/server/` — всё, что ходит в БД и наружу: `catalog.ts`, `recommendations.ts`, `leads.ts`, `integrations.ts`
- `src/app/api/` — тонкие HTTP-обёртки над `server/*`
- `src/components/Providers.tsx` — язык (RU/ҚАЗ), каталог, общее состояние расчёта (localStorage)
- `prisma/seed.ts` — демо-данные; **заменяется** на импорт из PDF меню / AmoCRM

## Рекомендации

`server/recommendations.ts`: скор = стартовый вес (`EventPick`) + 3 × число заявок этого мероприятия за 90 дней, где позицию выбрали. Каждая заявка (`Lead`) копит тренды. Алгоритм меняется внутри функции, API остаётся.

## Заглушки, которые ждут данных

- Фото блюд и залов; условия предоплаты, FAQ (`[в скобках]` на страницах)
- Цены и состав — демо из макета
- AmoCRM: `CrmClient` в `server/integrations.ts` (сейчас `NoopCrm`)
- Оплата: интерфейс `PaymentProvider` готов; онлайн-оплаты пока нет, на сайте текст из `lib/config.ts` (наличные, перевод, Kaspi)
- «до 700 гостей» вынесено в `lib/config.ts` (TODO: уточнить у клиента, в 2ГИС «до 1000»)
- Казахский перевод: основные заголовки и кнопки; остальное показывается по-русски (`<T ru kk />`)
