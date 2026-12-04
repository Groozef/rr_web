-- Описание мероприятия «Другое» и способы связи. Колонки необязательные, старый код их не трогает.
ALTER TABLE "Lead" ADD COLUMN "eventNote" TEXT;
ALTER TABLE "Lead" ADD COLUMN "contactVia" TEXT;
