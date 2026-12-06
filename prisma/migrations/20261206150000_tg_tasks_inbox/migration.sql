-- Пользователи Telegram (руководитель, менеджеры), задачи сотрудников, входящие сообщения. Только новые таблицы и колонка.
CREATE TABLE "TgUser" (
    "id" TEXT NOT NULL,
    "telegramId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'manager',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TgUser_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TgUser_telegramId_key" ON "TgUser"("telegramId");

CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT,
    "assigneeId" TEXT,
    "dueAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'open',
    "leadId" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "doneAt" TIMESTAMP(3),
    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Task_status_dueAt_idx" ON "Task"("status", "dueAt");
ALTER TABLE "Task" ADD CONSTRAINT "Task_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "TgUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "InboxMessage" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "channel" TEXT NOT NULL,
    "venue" TEXT,
    "contact" TEXT NOT NULL,
    "name" TEXT,
    "text" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'new',
    "leadId" TEXT,
    "externalId" TEXT,
    CONSTRAINT "InboxMessage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "InboxMessage_externalId_key" ON "InboxMessage"("externalId");
CREATE INDEX "InboxMessage_status_createdAt_idx" ON "InboxMessage"("status", "createdAt");

ALTER TABLE "Lead" ADD COLUMN "crmStage" TEXT;
