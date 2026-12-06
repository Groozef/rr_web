-- Вид услуги и пояснение. Колонки с запасом по умолчанию, старый код их не трогает.
ALTER TABLE "Addon" ADD COLUMN "mode" TEXT NOT NULL DEFAULT 'fixed';
ALTER TABLE "Addon" ADD COLUMN "note" TEXT;
