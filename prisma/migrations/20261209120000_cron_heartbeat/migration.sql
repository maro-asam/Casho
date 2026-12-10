-- Scheduled jobs' heartbeat (lib/cron): last run, failures, overlap lease and alert state.
CREATE TABLE "CronHeartbeat" (
    "job" TEXT NOT NULL,
    "lastStartedAt" TIMESTAMP(3),
    "lastFinishedAt" TIMESTAMP(3),
    "lastSource" TEXT,
    "lastDurationMs" INTEGER,
    "lastFailures" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lastResult" JSONB,
    "lastScheduledAt" TIMESTAMP(3),
    "failStreak" INTEGER NOT NULL DEFAULT 0,
    "alertedAt" TIMESTAMP(3),
    "lockedUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CronHeartbeat_pkey" PRIMARY KEY ("job")
);
