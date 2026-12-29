-- What the merchant came to Casho for, asked at signup (lib/onboarding/signup-need.ts).
-- Null on every account from before the question.

-- AlterTable
ALTER TABLE "User" ADD COLUMN "signupNeed" TEXT,
ADD COLUMN "currentPlatform" TEXT;
