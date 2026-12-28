-- CreateEnum
CREATE TYPE "ExpenseMethod" AS ENUM ('CASH', 'WALLET', 'BANK', 'CARD', 'OTHER');

-- CreateTable
CREATE TABLE "StoreExpense" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "branchId" TEXT,
    "category" TEXT NOT NULL,
    "label" TEXT,
    "amount" INTEGER NOT NULL,
    "spentAt" TIMESTAMP(3) NOT NULL,
    "method" "ExpenseMethod" NOT NULL DEFAULT 'CASH',
    "note" TEXT,
    "receiptUrl" TEXT,
    "recurringId" TEXT,
    "period" TEXT,
    "shiftEntryId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreExpense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoreRecurringExpense" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "branchId" TEXT,
    "category" TEXT NOT NULL,
    "label" TEXT,
    "amount" INTEGER NOT NULL,
    "method" "ExpenseMethod" NOT NULL DEFAULT 'CASH',
    "note" TEXT,
    "dayOfMonth" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startPeriod" TEXT NOT NULL,
    "lastPeriod" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreRecurringExpense_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoreExpense_shiftEntryId_key" ON "StoreExpense"("shiftEntryId");

-- CreateIndex
CREATE INDEX "StoreExpense_storeId_spentAt_idx" ON "StoreExpense"("storeId", "spentAt");

-- CreateIndex
CREATE INDEX "StoreExpense_storeId_branchId_spentAt_idx" ON "StoreExpense"("storeId", "branchId", "spentAt");

-- CreateIndex
CREATE UNIQUE INDEX "StoreExpense_recurringId_period_key" ON "StoreExpense"("recurringId", "period");

-- CreateIndex
CREATE INDEX "StoreRecurringExpense_storeId_isActive_idx" ON "StoreRecurringExpense"("storeId", "isActive");

-- AddForeignKey
ALTER TABLE "StoreExpense" ADD CONSTRAINT "StoreExpense_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreExpense" ADD CONSTRAINT "StoreExpense_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreExpense" ADD CONSTRAINT "StoreExpense_recurringId_fkey" FOREIGN KEY ("recurringId") REFERENCES "StoreRecurringExpense"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreExpense" ADD CONSTRAINT "StoreExpense_shiftEntryId_fkey" FOREIGN KEY ("shiftEntryId") REFERENCES "PosShiftEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreRecurringExpense" ADD CONSTRAINT "StoreRecurringExpense_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreRecurringExpense" ADD CONSTRAINT "StoreRecurringExpense_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

