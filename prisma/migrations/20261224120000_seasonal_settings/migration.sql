-- CreateTable
CREATE TABLE "SeasonalSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "christmas" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SeasonalSettings_pkey" PRIMARY KEY ("id")
);
