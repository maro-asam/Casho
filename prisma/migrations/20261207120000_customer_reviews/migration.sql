-- Shoppers write reviews on the product page; the merchant approves each one first.

-- CreateEnum
CREATE TYPE "ProductReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ProductReviewSource" AS ENUM ('MERCHANT', 'CUSTOMER');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'REVIEW_SUBMITTED';

-- AlterTable: every existing review was typed by the merchant and is live.
ALTER TABLE "ProductReview"
  ADD COLUMN "status" "ProductReviewStatus" NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN "source" "ProductReviewSource" NOT NULL DEFAULT 'MERCHANT',
  ADD COLUMN "moderatedAt" TIMESTAMP(3),
  ADD COLUMN "customerPhone" TEXT,
  ADD COLUMN "ipAddress" TEXT;

-- AlterTable
ALTER TABLE "StoreSettings" ADD COLUMN "customerReviews" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "ProductReview_storeId_status_createdAt_idx" ON "ProductReview"("storeId", "status", "createdAt");
