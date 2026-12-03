-- Онлайн-оплаты не будет: убираем таблицу предоплат (в ней нет данных, создавалась на время заготовки)
DROP TABLE IF EXISTS "Payment";

-- Состав тарифа и цена допа по залам
ALTER TABLE "MenuSet" ADD COLUMN "details" JSONB;
ALTER TABLE "Addon" ADD COLUMN "hallPrices" JSONB;
