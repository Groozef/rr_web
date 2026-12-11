-- Предоплаты по договорам и результат обзвона. Только добавление: старый код этих колонок и таблицы не использует.
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "contractId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "note" TEXT,
    "receiptUrl" TEXT,
    "actor" TEXT,
    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Payment_contractId_idx" ON "Payment"("contractId");

ALTER TABLE "Lead" ADD COLUMN "callDay" TEXT;
ALTER TABLE "Lead" ADD COLUMN "callSlot" INTEGER;
ALTER TABLE "Lead" ADD COLUMN "callResult" TEXT;
CREATE INDEX "Lead_callDay_callSlot_idx" ON "Lead"("callDay", "callSlot");
