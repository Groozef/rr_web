-- Выбор блюд внутри тарифа. Колонка необязательная, старый код её не трогает.
ALTER TABLE "Lead" ADD COLUMN "picks" JSONB;
