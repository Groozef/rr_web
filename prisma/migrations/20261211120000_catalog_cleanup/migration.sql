-- Правки заказчика (11.12.2026). Безопасно для старого кода: ничего не удаляем, лишнее прячем.
-- Свет и звук: обязательная услуга, всегда в расчёте.
UPDATE "Addon" SET "mode" = 'included' WHERE "id" = 'equip';
-- Бой посуды: 30 000 ₸ прибавляется к расчёту автоматически, карточки на сайте нет.
INSERT INTO "Addon" ("id", "name", "price", "mode", "note", "sort", "active")
VALUES ('breakage', 'Бой посуды (страховой взнос)', 30000, 'auto', 'Общий страховой взнос, добавляется к расчёту автоматически.', 99, true)
ON CONFLICT ("id") DO NOTHING;
-- Убраны с сайта по решению заказчика (в старых заявках остаются).
UPDATE "Addon" SET "active" = false WHERE "id" IN ('carpet', 'mapping', 'photozone', 'led');
-- Фото вместо «Фото- и видеосъёмки».
UPDATE "Addon" SET "name" = 'Фото', "mode" = 'request', "note" = 'Фотосъёмка мероприятия и фотоальбом. Состав съёмки и стоимость подскажет менеджер.' WHERE "id" = 'photo';
-- Фуршет: три категории, без цен.
UPDATE "Addon" SET "mode" = 'request', "note" = 'Доступны 3 категории фуршета. Детали и стоимость подскажет менеджер.' WHERE "id" = 'buffet';
-- «Оформление зала» и Decor Studio объединены в одну услугу.
UPDATE "Addon" SET "name" = 'Оформление зала и Decor Studio', "mode" = 'request', "note" = 'Надписи, скатерти, подсвечники, уличное оформление, стенд рассадки, салфетки с логотипом; цифровое украшение, живые цветы, незабываемый выход. Стоимость подскажет менеджер.' WHERE "id" = 'decor';
DELETE FROM "EventPick" WHERE "itemType" = 'addon' AND "itemId" IN ('carpet', 'mapping', 'photozone', 'led');
