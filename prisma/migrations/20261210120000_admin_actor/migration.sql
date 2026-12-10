-- Аддитивно: кто сделал действие в админке (вход через Telegram). Старый код колонку не использует.
ALTER TABLE "AdminLog" ADD COLUMN IF NOT EXISTS "actor" TEXT;
