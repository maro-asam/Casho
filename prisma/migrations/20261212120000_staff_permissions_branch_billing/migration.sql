-- Staff & branch management: per-member permissions, staff accounts made by the
-- store, member suspension, store audit log, owner-approved transfers (REJECTED),
-- and fees for additional branches (BranchCharge, BRANCH_CHARGE ledger rows).
-- Additive only: existing members keep their role presets (customPermissions =
-- false), existing branches stay FREE.

-- CreateEnum
CREATE TYPE "BranchBillingStatus" AS ENUM ('FREE', 'PENDING_PAYMENT', 'ACTIVE', 'PAST_DUE', 'CANCELED');

-- CreateEnum
CREATE TYPE "BranchBillingInterval" AS ENUM ('ONE_TIME', 'MONTHLY');

-- AlterEnum
ALTER TYPE "StoreRole" ADD VALUE 'STORE_CUSTOM';

-- AlterEnum
ALTER TYPE "BalanceTransactionType" ADD VALUE 'BRANCH_CHARGE';

-- AlterEnum

ALTER TYPE "NotificationType" ADD VALUE 'TRANSFER_REQUESTED';
ALTER TYPE "NotificationType" ADD VALUE 'TRANSFER_DECIDED';
ALTER TYPE "NotificationType" ADD VALUE 'BRANCH_BILLING';

-- AlterEnum
ALTER TYPE "TransferStatus" ADD VALUE 'REJECTED';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "managedByStoreId" TEXT;

-- AlterTable
ALTER TABLE "TopupRequest" ADD COLUMN     "branchId" TEXT;

-- AlterTable
ALTER TABLE "StoreMember" ADD COLUMN     "addedById" TEXT,
ADD COLUMN     "customPermissions" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "deactivatedAt" TIMESTAMP(3),
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "StoreInvitation" ADD COLUMN     "allBranches" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "branchIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "customPermissions" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Branch" ADD COLUMN     "billingInterval" "BranchBillingInterval",
ADD COLUMN     "billingPeriods" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "billingPrice" INTEGER,
ADD COLUMN     "billingStatus" "BranchBillingStatus" NOT NULL DEFAULT 'FREE',
ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "paidUntil" TIMESTAMP(3),
ADD COLUMN     "renewalFailedAt" TIMESTAMP(3),
ADD COLUMN     "requestId" TEXT;

-- AlterTable
ALTER TABLE "StockTransfer" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "cancelledById" TEXT,
ADD COLUMN     "rejectedAt" TIMESTAMP(3),
ADD COLUMN     "rejectedById" TEXT,
ADD COLUMN     "rejectionReason" TEXT;

-- CreateTable
CREATE TABLE "BranchCharge" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "period" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "interval" "BranchBillingInterval" NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3),
    "balanceTransactionId" TEXT,
    "topupRequestId" TEXT,
    "paidById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BranchCharge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoreAuditLog" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "branchId" TEXT,
    "before" JSONB,
    "after" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoreAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BranchCharge_balanceTransactionId_key" ON "BranchCharge"("balanceTransactionId");

-- CreateIndex
CREATE INDEX "BranchCharge_storeId_createdAt_idx" ON "BranchCharge"("storeId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BranchCharge_branchId_period_key" ON "BranchCharge"("branchId", "period");

-- CreateIndex
CREATE INDEX "StoreAuditLog_storeId_createdAt_idx" ON "StoreAuditLog"("storeId", "createdAt");

-- CreateIndex
CREATE INDEX "StoreAuditLog_storeId_resourceType_resourceId_idx" ON "StoreAuditLog"("storeId", "resourceType", "resourceId");

-- CreateIndex
CREATE INDEX "StoreAuditLog_storeId_actorId_createdAt_idx" ON "StoreAuditLog"("storeId", "actorId", "createdAt");

-- CreateIndex
CREATE INDEX "User_managedByStoreId_idx" ON "User"("managedByStoreId");

-- CreateIndex
CREATE UNIQUE INDEX "Branch_requestId_key" ON "Branch"("requestId");

-- CreateIndex
CREATE INDEX "Branch_billingStatus_paidUntil_idx" ON "Branch"("billingStatus", "paidUntil");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_managedByStoreId_fkey" FOREIGN KEY ("managedByStoreId") REFERENCES "Store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopupRequest" ADD CONSTRAINT "TopupRequest_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BranchCharge" ADD CONSTRAINT "BranchCharge_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BranchCharge" ADD CONSTRAINT "BranchCharge_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreAuditLog" ADD CONSTRAINT "StoreAuditLog_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreAuditLog" ADD CONSTRAINT "StoreAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_rejectedById_fkey" FOREIGN KEY ("rejectedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

