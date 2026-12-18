-- Deposit (عربون) on cash on delivery: the merchant's rules on StorePaymentSettings
-- and what each order asked / received. Additive only: every store starts OFF.

-- CreateEnum
CREATE TYPE "CodDepositMode" AS ENUM ('OFF', 'FIXED', 'PERCENT', 'SHIPPING');

-- CreateEnum
CREATE TYPE "CodDepositAudience" AS ENUM ('ALL', 'RISKY', 'NEW_CUSTOMERS');

-- AlterTable
ALTER TABLE "StorePaymentSettings"
  ADD COLUMN "codDepositMode" "CodDepositMode" NOT NULL DEFAULT 'OFF',
  ADD COLUMN "codDepositValue" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "codDepositMin" INTEGER,
  ADD COLUMN "codDepositMax" INTEGER,
  ADD COLUMN "codDepositMinOrder" INTEGER,
  ADD COLUMN "codDepositAudience" "CodDepositAudience" NOT NULL DEFAULT 'ALL',
  ADD COLUMN "codDepositMethods" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "codDepositNote" TEXT;

-- AlterTable
ALTER TABLE "Order"
  ADD COLUMN "depositAmount" INTEGER,
  ADD COLUMN "depositMethod" TEXT,
  ADD COLUMN "depositPaidAt" TIMESTAMP(3),
  ADD COLUMN "depositReference" TEXT;
