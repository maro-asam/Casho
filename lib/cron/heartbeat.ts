/**
 * Runs a scheduled job and leaves its heartbeat (`CronHeartbeat`): when it ran,
 * from where, how long it took and which steps failed. A lease on the row keeps
 * two runs of a job from overlapping (cron-job.org, the daily backup and an
 * admin's button can all start one). The rules live in ./jobs.ts.
 */
import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { alertAdmins } from "./alert";
import {
  CRON_JOBS,
  CRON_JOB_KEYS,
  alertAfterRun,
  alertMessage,
  cronHealth,
  isRunning,
  watchdogPlan,
  type CronJobKey,
  type CronSource,
} from "./jobs";
import { cronSteps, type CronStep } from "./registry";
import { bearerMatches } from "@/lib/security/bearer";

export type CronRunResult =
  | { job: CronJobKey; ran: false; reason: "busy" }
  | { job: CronJobKey; ran: true; source: CronSource; durationMs: number; failures: string[]; results: Record<string, unknown> };

type Clock = () => Date;
const systemClock: Clock = () => new Date();

function errorText(error: unknown) {
  return (error instanceof Error ? error.message : String(error)).slice(0, 300);
}

function toJson(value: Record<string, unknown>): Prisma.InputJsonValue {
  try {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  } catch {
    return { note: "result could not be saved" };
  }
}

/**
 * Runs `job` once unless a run of it is already going. Every step runs even when
 * one before it failed; a failed step is logged, recorded and, if it keeps
 * failing, reported to the admins. Never throws for a failed step.
 */
export async function runCronJob(
  job: CronJobKey,
  source: CronSource,
  steps: CronStep[] = cronSteps(job),
  clock: Clock = systemClock,
): Promise<CronRunResult> {
  const def = CRON_JOBS[job];
  const startedAt = clock();

  await prisma.cronHeartbeat.createMany({ data: [{ job }], skipDuplicates: true });
  const claimed = await prisma.cronHeartbeat.updateMany({
    where: { job, OR: [{ lockedUntil: null }, { lockedUntil: { lte: startedAt } }] },
    data: { lockedUntil: new Date(startedAt.getTime() + def.leaseMs), lastStartedAt: startedAt, lastSource: source },
  });
  if (claimed.count === 0) return { job, ran: false, reason: "busy" };

  const results: Record<string, unknown> = {};
  const failures: string[] = [];
  for (const step of steps) {
    try {
      results[step.key] = await step.run();
    } catch (error) {
      console.error(`[cron] ${job} → ${step.key}`, error);
      failures.push(step.key);
      results[step.key] = { error: errorText(error) };
    }
  }

  const finishedAt = clock();
  const durationMs = finishedAt.getTime() - startedAt.getTime();
  const before = await prisma.cronHeartbeat.findUnique({ where: { job }, select: { failStreak: true, alertedAt: true } });
  const failStreak = failures.length > 0 ? (before?.failStreak ?? 0) + 1 : 0;
  const alert = alertAfterRun(def, { source, failures, failStreak, alertedAt: before?.alertedAt ?? null }, finishedAt);

  await prisma.cronHeartbeat.update({
    where: { job },
    data: {
      lastFinishedAt: finishedAt,
      lastDurationMs: durationMs,
      lastFailures: failures,
      lastResult: toJson(results),
      ...(source === "scheduler" && { lastScheduledAt: finishedAt }),
      failStreak,
      ...(alert === "failing" && { alertedAt: finishedAt }),
      ...(alert === "recovered" && { alertedAt: null }),
      lockedUntil: null,
    },
  });

  if (alert) await alertAdmins(job, alertMessage(def, alert, { steps: failures, streak: failStreak }));
  return { job, ran: true, source, durationMs, failures, results };
}

/** `Authorization: Bearer <CRON_SECRET>` — what cron-job.org sends, and what Vercel Cron sends by itself when CRON_SECRET is set. */
export function isCronRequest(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  return bearerMatches(req.headers.get("authorization"), secret);
}

/**
 * The route handler for a job's own cron URL. A failed step still answers 200,
 * as before: the heartbeat and the admin alerts report it, and an HTTP error
 * would only push cron-job.org towards disabling the whole job.
 */
export function cronRouteHandler(job: CronJobKey) {
  return async (req: NextRequest) => {
    if (!isCronRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json(await runCronJob(job, "scheduler"));
  };
}

/** The watchdog's own row: proof the daily backup itself is being called. */
export const WATCHDOG_ROW = "watchdog";

/**
 * The daily backup (Vercel Cron → /api/cron/watchdog): for every critical job
 * whose scheduler stopped, tell the admins (once a day at most) and run it now.
 */
export async function runWatchdog(clock: Clock = systemClock) {
  const now = clock();
  const critical = CRON_JOB_KEYS.filter((key) => CRON_JOBS[key].critical);
  const rows = await prisma.cronHeartbeat.findMany({ where: { job: { in: critical } } });

  const report: Record<string, { health: string; alerted: boolean; backup: CronRunResult | null }> = {};
  for (const key of critical) {
    const def = CRON_JOBS[key];
    const plan = watchdogPlan(def, rows.find((row) => row.job === key) ?? null, now);
    // Alert first: if the backup run dies on a timeout, the admins still know.
    if (plan.alert) {
      await prisma.cronHeartbeat.upsert({ where: { job: key }, create: { job: key, alertedAt: now }, update: { alertedAt: now } });
      const sinceMs = plan.health.state === "late" ? plan.health.sinceMs : null;
      await alertAdmins(key, alertMessage(def, "late", { sinceMs, backup: plan.runBackup }));
    }
    const backup = plan.runBackup ? await runCronJob(key, "backup", cronSteps(key), clock) : null;
    report[key] = { health: plan.health.state, alerted: plan.alert, backup };
  }

  const finishedAt = clock();
  await prisma.cronHeartbeat.upsert({
    where: { job: WATCHDOG_ROW },
    create: { job: WATCHDOG_ROW, lastStartedAt: now, lastFinishedAt: finishedAt, lastScheduledAt: finishedAt, lastSource: "scheduler" },
    update: { lastStartedAt: now, lastFinishedAt: finishedAt, lastScheduledAt: finishedAt, lastSource: "scheduler" },
  });
  return report;
}

/** Every job's heartbeat and health for the admin overview; null when it can't be read. */
export async function loadCronStatus(now = new Date()) {
  try {
    const rows = await prisma.cronHeartbeat.findMany();
    const jobs = CRON_JOB_KEYS.map((key) => {
      const def = CRON_JOBS[key];
      const hb = rows.find((row) => row.job === key) ?? null;
      return { def, hb, health: cronHealth(def, hb, now), running: isRunning(hb, now) };
    });
    const watchdog = rows.find((row) => row.job === WATCHDOG_ROW) ?? null;
    return { jobs, watchdogAt: watchdog?.lastFinishedAt ?? null };
  } catch (error) {
    console.error("[cron] status", error);
    return null;
  }
}
