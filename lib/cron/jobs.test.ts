import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CRON_JOBS,
  FAIL_ALERT_STREAK,
  REALERT_MS,
  alertAfterRun,
  alertMessage,
  arDuration,
  cronHealth,
  watchdogPlan,
  type HeartbeatFacts,
} from "./jobs";

const MIN = 60_000;
const HOUR = 60 * MIN;
const now = new Date("2026-12-09T12:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);
const hourly = CRON_JOBS["renew-subscriptions"];
const domains = CRON_JOBS["verify-domains"];

function hb(over: Partial<HeartbeatFacts> = {}): HeartbeatFacts {
  return {
    lastStartedAt: ago(20 * MIN),
    lastFinishedAt: ago(19 * MIN),
    lastScheduledAt: ago(19 * MIN),
    lastFailures: [],
    failStreak: 0,
    alertedAt: null,
    lockedUntil: null,
    ...over,
  };
}

describe("cronHealth", () => {
  it("is ok when its scheduler ran it lately with no failed step", () => {
    expect(cronHealth(hourly, hb(), now)).toEqual({ state: "ok" });
  });

  it("tolerates one missed hour and calls two a stop", () => {
    expect(cronHealth(hourly, hb({ lastScheduledAt: ago(2 * HOUR) }), now).state).toBe("ok");
    expect(cronHealth(hourly, hb({ lastScheduledAt: ago(3 * HOUR) }), now)).toEqual({ state: "late", sinceMs: 3 * HOUR });
  });

  it("measures lateness from the scheduler's runs, so a backup or admin run never hides a stopped cron", () => {
    const backupOnly = hb({ lastScheduledAt: ago(30 * HOUR), lastFinishedAt: ago(5 * MIN), lastStartedAt: ago(6 * MIN) });
    expect(cronHealth(hourly, backupOnly, now).state).toBe("late");
  });

  it("a critical job that never ran is late; an optional one is just not scheduled", () => {
    expect(cronHealth(hourly, null, now)).toEqual({ state: "late", sinceMs: null });
    expect(cronHealth(domains, null, now)).toEqual({ state: "unscheduled" });
  });

  it("reports the failed steps of a run that was on time", () => {
    expect(cronHealth(hourly, hb({ lastFailures: ["domains"], failStreak: 3 }), now)).toEqual({ state: "failing", steps: ["domains"], streak: 3 });
  });
});

describe("alertAfterRun", () => {
  const failed = { source: "scheduler" as const, failures: ["subscriptions"], alertedAt: null };

  it("ignores one failed run and alerts on the second in a row", () => {
    expect(alertAfterRun(hourly, { ...failed, failStreak: 1 }, now)).toBeNull();
    expect(alertAfterRun(hourly, { ...failed, failStreak: FAIL_ALERT_STREAK }, now)).toBe("failing");
  });

  it("reminds at most once per window while it keeps failing", () => {
    expect(alertAfterRun(hourly, { ...failed, failStreak: 5, alertedAt: ago(HOUR) }, now)).toBeNull();
    expect(alertAfterRun(hourly, { ...failed, failStreak: 30, alertedAt: ago(REALERT_MS + MIN) }, now)).toBe("failing");
  });

  it("the daily watchdog's reminder isn't skipped when it fires earlier in its hour than yesterday", () => {
    expect(REALERT_MS).toBeLessThan(23 * HOUR);
  });

  it("says it recovered only when its own scheduler ran it cleanly", () => {
    const clean = { failures: [], failStreak: 0, alertedAt: ago(3 * HOUR) };
    expect(alertAfterRun(hourly, { ...clean, source: "scheduler" }, now)).toBe("recovered");
    expect(alertAfterRun(hourly, { ...clean, source: "backup" }, now)).toBeNull();
    expect(alertAfterRun(hourly, { ...clean, source: "admin" }, now)).toBeNull();
    expect(alertAfterRun(hourly, { ...clean, source: "scheduler", alertedAt: null }, now)).toBeNull();
  });

  it("never alerts for an optional job", () => {
    expect(alertAfterRun(domains, { ...failed, failStreak: 10 }, now)).toBeNull();
  });
});

describe("watchdogPlan", () => {
  it("runs a late critical job and tells the admins", () => {
    expect(watchdogPlan(hourly, hb({ lastScheduledAt: ago(10 * HOUR) }), now)).toMatchObject({ runBackup: true, alert: true });
    expect(watchdogPlan(hourly, null, now)).toMatchObject({ runBackup: true, alert: true });
  });

  it("doesn't repeat the alert it sent recently, but still runs the job", () => {
    const plan = watchdogPlan(hourly, hb({ lastScheduledAt: ago(30 * HOUR), alertedAt: ago(2 * HOUR) }), now);
    expect(plan).toMatchObject({ runBackup: true, alert: false });
  });

  it("leaves a run in progress alone", () => {
    const plan = watchdogPlan(hourly, hb({ lastScheduledAt: ago(10 * HOUR), lockedUntil: new Date(now.getTime() + MIN) }), now);
    expect(plan.runBackup).toBe(false);
  });

  it("does nothing while the scheduler is on time, or for optional jobs", () => {
    expect(watchdogPlan(hourly, hb(), now)).toMatchObject({ runBackup: false, alert: false });
    expect(watchdogPlan(domains, hb({ lastScheduledAt: ago(50 * HOUR) }), now)).toMatchObject({ runBackup: false, alert: false });
  });
});

describe("alert text", () => {
  it("counts in Egyptian Arabic", () => {
    expect(arDuration(HOUR)).toBe("ساعة");
    expect(arDuration(2 * HOUR)).toBe("ساعتين");
    expect(arDuration(5 * HOUR)).toBe("٥ ساعات");
    expect(arDuration(30 * HOUR)).toBe("٣٠ ساعة");
    expect(arDuration(72 * HOUR)).toBe("٣ أيام");
    expect(arDuration(10 * MIN)).toBe("١٠ دقايق");
  });

  it("tells the admins what stopped and what to check", () => {
    const late = alertMessage(hourly, "late", { sinceMs: 5 * HOUR, backup: true });
    expect(late.heading).toContain("٥ ساعات");
    expect(late.lines.join("\n")).toContain("/api/cron/renew-subscriptions");
    const failing = alertMessage(hourly, "failing", { steps: ["kashierTopups", "domains"], streak: 2 });
    expect(failing.lines[0]).toContain("شحنات Kashier");
    expect(failing.lines[0]).toContain("تجديد الدومينات");
  });
});

describe("cron wiring", () => {
  const root = join(__dirname, "..", "..");

  it("vercel.json only has crons Vercel's Hobby plan deploys (at most once a day), and they exist", () => {
    const config = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")) as { crons?: { path: string; schedule: string }[] };
    expect(config.crons?.length).toBeGreaterThan(0);
    for (const cron of config.crons ?? []) {
      const [minute, hour, ...rest] = cron.schedule.trim().split(/\s+/);
      expect(rest).toHaveLength(3);
      // A fixed minute and hour = once a day; "*", "/", "," or "-" would run more often and fail the deploy.
      expect(minute, cron.schedule).toMatch(/^\d+$/);
      expect(hour, cron.schedule).toMatch(/^\d+$/);
      expect(() => readFileSync(join(root, "app", cron.path, "route.ts"))).not.toThrow();
    }
    expect(config.crons?.map((c) => c.path)).toContain("/api/cron/watchdog");
  });

  it("every cron route runs through the heartbeat, so a stopped one is seen", () => {
    const dir = join(root, "app", "api", "cron");
    for (const name of readdirSync(dir)) {
      if (name === "watchdog") continue;
      const source = readFileSync(join(dir, name, "route.ts"), "utf8");
      expect(Object.keys(CRON_JOBS), `app/api/cron/${name} has no entry in lib/cron/jobs.ts`).toContain(name);
      expect(source, `app/api/cron/${name} must use cronRouteHandler`).toContain(`cronRouteHandler("${name}")`);
    }
  });
});
