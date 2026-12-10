/**
 * The cron heartbeat against a real Postgres: an in-memory PGlite database
 * built from prisma/schema.prisma (nothing here touches DATABASE_URL). Jobs run
 * fake steps; Telegram and email are spies. Covers the overlap lease, a failing
 * step that doesn't stop the rest, the alert on the second failure in a row and
 * on recovery, and the daily watchdog running a job whose scheduler stopped.
 */
import { spawnSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const load = (specifier: string) => import(/* @vite-ignore */ specifier);
const hasPglite = await load("@electric-sql/pglite-socket").then(
  () => true,
  () => false,
);

type Step = { key: string; run: () => Promise<unknown> };

const state = vi.hoisted(() => ({
  prisma: null as unknown as PrismaClient,
  telegram: [] as string[],
  emails: [] as { to: string; subject: string }[],
  /** What the registry hands the watchdog for a job. */
  steps: [] as Step[],
}));

vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return state.prisma;
  },
}));
vi.mock("@/lib/notifications/telegram", () => ({
  sendTelegramMessage: async (text: string) => {
    state.telegram.push(text);
  },
}));
vi.mock("@/lib/mail", () => ({ isMailConfigured: () => true }));
vi.mock("@/lib/notifications/email/deliver", () => ({
  deliver: async (mail: { to: string; subject: string }) => {
    state.emails.push({ to: mail.to, subject: mail.subject });
    return true;
  },
}));
vi.mock("@/lib/cron/registry", () => ({ cronSteps: () => state.steps }));

const { runCronJob, runWatchdog, loadCronStatus, WATCHDOG_ROW } = await import("./heartbeat");

type Servers = { stop: () => Promise<void> };
let servers: Servers | null = null;

beforeAll(async () => {
  if (!hasPglite) return;
  const ddl = spawnSync("npx", ["prisma", "migrate", "diff", "--from-empty", "--to-schema", "prisma/schema.prisma", "--script"], { encoding: "utf8" });
  if (ddl.status !== 0) throw new Error(ddl.stderr);
  const sql = ddl.stdout
    .split("\n")
    .filter((l) => !l.startsWith("Loaded Prisma config"))
    .join("\n");

  const { PGlite } = await load("@electric-sql/pglite");
  const { PGLiteSocketServer } = await load("@electric-sql/pglite-socket");
  const pg = await import("pg");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("@prisma/client");

  const db = await PGlite.create();
  await db.exec(sql);
  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1" });
  await server.start();
  const pool = new pg.default.Pool({ connectionString: `postgresql://postgres:postgres@${server.getServerConn()}/postgres`, max: 1 });
  pool.on("error", () => {});
  state.prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  servers = {
    stop: async () => {
      await state.prisma.$disconnect();
      await pool.end();
      await server.stop();
      await db.close();
    },
  };

  await state.prisma.user.createMany({
    data: [
      { email: "owner@example.com", role: "SUPER_ADMIN" },
      { email: "support@example.com", role: "ADMIN" },
    ],
  });
});

afterAll(async () => {
  await servers?.stop();
});

const MIN = 60_000;
const HOUR = 60 * MIN;
const t0 = new Date("2026-12-09T08:00:00Z");
const at = (ms: number) => () => new Date(t0.getTime() + ms);

const ok = (key: string, value: unknown = { done: 1 }): Step => ({ key, run: async () => value });
const boom = (key: string): Step => ({
  key,
  run: async () => {
    throw new Error(`${key} exploded`);
  },
});

const row = (job: string) => state.prisma.cronHeartbeat.findUnique({ where: { job } });

describe.skipIf(!hasPglite)("cron heartbeat", () => {
  beforeEach(async () => {
    await state.prisma.cronHeartbeat.deleteMany();
    state.telegram = [];
    state.emails = [];
    state.steps = [];
  });

  it("records a clean scheduler run and frees the lease", async () => {
    const result = await runCronJob("renew-subscriptions", "scheduler", [ok("kashierTopups"), ok("subscriptions", { renewed: 3 })], at(0));
    expect(result).toMatchObject({ ran: true, failures: [], results: { subscriptions: { renewed: 3 } } });

    const hb = await row("renew-subscriptions");
    expect(hb).toMatchObject({ lastSource: "scheduler", lastFailures: [], failStreak: 0, lockedUntil: null, alertedAt: null });
    expect(hb?.lastScheduledAt?.getTime()).toBe(t0.getTime());
    expect(hb?.lastResult).toEqual({ kashierTopups: { done: 1 }, subscriptions: { renewed: 3 } });
    expect(state.telegram).toEqual([]);
  });

  it("never runs a job twice at once, and takes over a lease left by a run that died", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const slow = runCronJob("renew-subscriptions", "scheduler", [{ key: "subscriptions", run: () => gate }], at(0));
    await vi.waitFor(async () => expect((await row("renew-subscriptions"))?.lockedUntil).not.toBeNull());

    expect(await runCronJob("renew-subscriptions", "admin", [ok("subscriptions")], at(MIN))).toEqual({ job: "renew-subscriptions", ran: false, reason: "busy" });
    release();
    await slow;

    // A run killed mid-way (timeout) leaves its lease; past it, the next run goes ahead.
    await state.prisma.cronHeartbeat.update({ where: { job: "renew-subscriptions" }, data: { lockedUntil: new Date(t0.getTime() + 15 * MIN) } });
    expect((await runCronJob("renew-subscriptions", "scheduler", [ok("subscriptions")], at(10 * MIN))).ran).toBe(false);
    expect((await runCronJob("renew-subscriptions", "scheduler", [ok("subscriptions")], at(16 * MIN))).ran).toBe(true);
  });

  it("runs every step when one fails, alerts on the second failing run, then once it recovers", async () => {
    const after: string[] = [];
    const steps = (failing: boolean) => [
      failing ? boom("kashierTopups") : ok("kashierTopups"),
      { key: "subscriptions", run: async () => after.push("subscriptions") },
    ];

    const first = await runCronJob("renew-subscriptions", "scheduler", steps(true), at(0));
    expect(first).toMatchObject({ ran: true, failures: ["kashierTopups"], results: { kashierTopups: { error: "kashierTopups exploded" } } });
    expect(after).toEqual(["subscriptions"]);
    expect(await row("renew-subscriptions")).toMatchObject({ failStreak: 1, lastFailures: ["kashierTopups"], alertedAt: null });
    expect(state.telegram).toEqual([]);

    await runCronJob("renew-subscriptions", "scheduler", steps(true), at(HOUR));
    expect(await row("renew-subscriptions")).toMatchObject({ failStreak: 2 });
    expect(state.telegram).toHaveLength(1);
    expect(state.telegram[0]).toContain("شحنات Kashier");
    // Only super admins get the email; Telegram goes to the admin chat.
    expect(state.emails.map((e) => e.to)).toEqual(["owner@example.com"]);

    await runCronJob("renew-subscriptions", "scheduler", steps(true), at(2 * HOUR));
    expect(state.telegram).toHaveLength(1);

    await runCronJob("renew-subscriptions", "scheduler", steps(false), at(3 * HOUR));
    expect(await row("renew-subscriptions")).toMatchObject({ failStreak: 0, lastFailures: [], alertedAt: null });
    expect(state.telegram).toHaveLength(2);
    expect(state.telegram[1]).toContain("رجع يشتغل");
  });

  it("the watchdog runs a job whose scheduler stopped, alerts once a day, and waits for the scheduler to call it fixed", async () => {
    await runCronJob("renew-subscriptions", "scheduler", [ok("subscriptions")], at(0));
    state.steps = [ok("subscriptions", { renewed: 1 })];

    // An hour later the scheduler is on time: nothing to do.
    const calm = await runWatchdog(at(HOUR));
    expect(calm["renew-subscriptions"]).toMatchObject({ health: "ok", alerted: false, backup: null });
    expect(state.telegram).toEqual([]);

    // cron-job.org stopped: ten hours without a run.
    const day1 = await runWatchdog(at(10 * HOUR));
    expect(day1["renew-subscriptions"]).toMatchObject({ health: "late", alerted: true, backup: { ran: true, source: "backup", failures: [] } });
    expect(state.telegram).toHaveLength(1);
    expect(state.telegram[0]).toContain("واقف");
    expect(state.telegram[0]).toContain("الاحتياطي اليومي هيشغّله");
    const afterBackup = await row("renew-subscriptions");
    expect(afterBackup).toMatchObject({ lastSource: "backup" });
    // The backup ran, but the scheduler is still the thing that's broken.
    expect(afterBackup?.lastScheduledAt?.getTime()).toBe(t0.getTime());
    expect(afterBackup?.alertedAt).not.toBeNull();

    // Next day, 40 minutes earlier in its hour: still stopped, reminded again, run again.
    const day2 = await runWatchdog(at(10 * HOUR + 24 * HOUR - 40 * MIN));
    expect(day2["renew-subscriptions"]).toMatchObject({ alerted: true, backup: { ran: true } });
    expect(state.telegram).toHaveLength(2);

    // cron-job.org is fixed: its first clean run closes the problem.
    await runCronJob("renew-subscriptions", "scheduler", [ok("subscriptions")], at(40 * HOUR));
    expect(state.telegram).toHaveLength(3);
    expect(state.telegram[2]).toContain("رجع يشتغل");

    const watchdog = await row(WATCHDOG_ROW);
    expect(watchdog?.lastFinishedAt).not.toBeNull();
  });

  it("the watchdog alerts about a job that never ran at all", async () => {
    state.steps = [ok("subscriptions")];
    const report = await runWatchdog(at(0));
    expect(report["renew-subscriptions"]).toMatchObject({ health: "late", alerted: true, backup: { ran: true } });
    expect(state.telegram[0]).toContain("مااشتغلش ولا مرة");
  });

  it("gives the admin overview every job's health", async () => {
    await runCronJob("renew-subscriptions", "scheduler", [ok("subscriptions"), boom("domains")], at(0));
    const status = await loadCronStatus(new Date(t0.getTime() + 5 * MIN));
    expect(status?.jobs.map((j) => [j.def.key, j.health.state])).toEqual([
      ["renew-subscriptions", "failing"],
      ["verify-domains", "unscheduled"],
      ["run-imports", "unscheduled"],
    ]);
    expect(status?.watchdogAt).toBeNull();
  });
});
