# Подключение интеграций (пошагово)

Все переменные задаются в Vercel → Settings → Environment Variables (Production и Preview), после этого Redeploy.
Пока переменной нет, соответствующая часть работает «вхолостую» и ничего не ломает.

## 1. Telegram-бот и мини-приложение
1. В Telegram откройте @BotFather → `/newbot` → имя и ник → получите токен → `TELEGRAM_BOT_TOKEN`.
2. Придумайте длинную строку → `TELEGRAM_WEBHOOK_SECRET`. Задайте `SITE_URL` и ваш Telegram ID → `TELEGRAM_OWNER_IDS`
   (ID покажет бот по команде `/start`, пока вас нет в списке).
3. Включите веб-хук (один раз, подставьте свои значения):
   `https://api.telegram.org/bot<ТОКЕН>/setWebhook?url=<SITE_URL>/api/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>`
4. Кнопка меню бота открывает мини-приложение: @BotFather → `/mybots` → бот → Bot Settings → Menu Button → URL `<SITE_URL>/tg`.
5. Сотрудники пишут боту `/start`, присылают ID руководителю, тот добавляет их в админке: «Команда».

## 2. Напоминания по задачам (утро, обед, вечер)
`CRON_SECRET` в Vercel и в GitHub (Settings → Secrets → Actions: `CRON_SECRET`, `SITE_URL`). Расписание лежит в `.github/workflows/digest.yml`
(09:00, 13:00, 18:00 по Алматы). Проверка вручную: Actions → digest → Run workflow.

## 3. Google Таблица «Операционка»
Откройте таблицу → Расширения → Apps Script → вставьте `docs/sheets-tasks.gs` → Свойства скрипта: `SITE_URL`, `SHEETS_TOKEN`
(тот же, что в Vercel). Запустите `syncFromSite`, затем добавьте триггеры: `syncFromSite` раз в 5 минут, `pushToSite` при изменении.

## 4. Входящие сообщения (Wazzup)
Секрет → `INBOX_WEBHOOK_SECRET`. В Wazzup задайте адрес веб-хука `<SITE_URL>/api/inbox/wazzup?secret=<секрет>`.
`WAZZUP_CHANNELS` — какой канал (номер) банкетный зал, а какой рестобар. Формат сообщений сверить с документацией Wazzup на первом тесте.

## 5. amoCRM
`AMO_DOMAIN`, `AMO_TOKEN` (Настройки → Интеграции → создать внутреннюю интеграцию → долгосрочный токен).
Веб-хук этапов: Настройки → Веб-хуки → `<SITE_URL>/api/amo/webhook?secret=<AMO_WEBHOOK_SECRET>`, событие «Смена статуса сделки».
