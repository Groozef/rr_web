-- «Аренда льда» убрана из каталога по решению заказчика. Услугу не удаляем, а прячем: в старых заявках остаётся её идентификатор.
UPDATE "Addon" SET "active" = false WHERE "id" = 'ice';
DELETE FROM "EventPick" WHERE "itemType" = 'addon' AND "itemId" = 'ice';
