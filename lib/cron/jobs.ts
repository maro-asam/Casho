import { numberFormat, tr } from "@/lib/i18n/dashboard";
/**
 * Casho's scheduled jobs and the rules for their health. Pure: no DB, no clock.
 *
 * Each job runs when an external scheduler (cron-job.org) calls /api/cron/<job>
 * with `Authorization: Bearer <CRON_SECRET>`. Every run leaves a heartbeat
 * (`CronHeartbeat`, lib/cron/heartbeat.ts). A **critical** job also alerts the
 * admins (Telegram + email) when it stops or keeps failing, and the daily
 * Vercel cron (/api/cron/watchdog) runs it as a backup when it's late.
 */

export type CronJobKey = "renew-subscriptions" | "verify-domains" | "run-imports";

/** Who started a run: the job's own cron URL, the daily watchdog, or an admin's button. */
export type CronSource = "scheduler" | "backup" | "admin";

export type CronJobDef = {
  key: CronJobKey;
  label: string;
  what: string;
  /** How often its scheduler is meant to call it (display only). */
  every: string;
  /** Late once its own scheduler hasn't finished a run for this long. */
  lateAfterMs: number;
  /** How long a run holds the lease; past it, a run that died is assumed gone. */
  leaseMs: number;
  /** Alerts admins and gets the daily backup run. */
  critical: boolean;
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const CRON_JOBS: Record<CronJobKey, CronJobDef> = {
  "renew-subscriptions": {
    key: "renew-subscriptions",
    get label() { return tr("التجديد كل ساعة"); },
    get what() { return tr("بيجدد الاشتراكات ويقفل المتأخرة، يحسب شحنات Kashier اللي الرد بتاعها مجاش، يجدد الدومينات ويبعت تنبيهات المندوبين."); },
    get every() { return tr("كل ساعة"); },
    // One missed hour is tolerated; two in a row is a stopped cron.
    lateAfterMs: 2.5 * HOUR,
    leaseMs: 15 * MINUTE,
    critical: true,
  },
  "verify-domains": {
    key: "verify-domains",
    get label() { return tr("فحص الدومينات المربوطة"); },
    get what() { return tr("بيفعّل الدومين لما الـ DNS بتاعه يظبط، ويعلّم اللي باظ."); },
    get every() { return tr("كل ١٠–٣٠ دقيقة"); },
    lateAfterMs: 2 * HOUR,
    leaseMs: 5 * MINUTE,
    critical: false,
  },
  "run-imports": {
    key: "run-imports",
    get label() { return tr("الاستيراد من Shopify و WooCommerce"); },
    get what() { return tr("بيكمّل استيراد المتجر لما صفحة الاستيراد تبقى مقفولة."); },
    get every() { return tr("كل دقيقة"); },
    lateAfterMs: 30 * MINUTE,
    leaseMs: 2 * MINUTE,
    critical: false,
  },
};

export const CRON_JOB_KEYS = Object.keys(CRON_JOBS) as CronJobKey[];

export function isCronJobKey(value: unknown): value is CronJobKey {
  return typeof value === "string" && Object.hasOwn(CRON_JOBS, value);
}

/** The hourly job's steps, in the order they run (lib/cron/registry.ts). */
export const STEP_LABELS: Record<string, string> = {
  get kashierTopups() { return tr("شحنات Kashier"); },
  get subscriptions() { return tr("تجديد الاشتراكات"); },
  get branches() { return tr("رسوم الفروع"); },
  get sales() { return tr("عمولات المندوبين"); },
  get salesAlerts() { return tr("تنبيهات المندوبين"); },
  get unpaidOrders() { return tr("الطلبات اللي متدفعتش"); },
  get domains() { return tr("تجديد الدومينات"); },
  get analytics() { return tr("تنظيف التحليلات"); },
  get leadConversions() { return tr("تحويل الليدز"); },
  get leadReminders() { return tr("تذكيرات الليدز"); },
  get domainChecks() { return tr("فحص الدومينات"); },
  get imports() { return tr("الاستيراد"); },
};

export const stepLabel = (key: string) => STEP_LABELS[key] ?? key;

/** A failing run alerts once this many runs in a row had a failed step (one blip is noise). */
export const FAIL_ALERT_STREAK = 2;
/**
 * While a problem lasts, the admins are reminded at most this often. Under a day:
 * the daily watchdog fires anywhere within its hour, and a 24h gap would skip days.
 */
export const REALERT_MS = 20 * HOUR;

/** What the heartbeat row says (the fields the rules read). */
export type HeartbeatFacts = {
  lastStartedAt: Date | null;
  lastFinishedAt: Date | null;
  lastScheduledAt: Date | null;
  lastFailures: string[];
  failStreak: number;
  alertedAt: Date | null;
  lockedUntil: Date | null;
};

export type CronHealth =
  /** Its scheduler ran it recently and every step went fine. */
  | { state: "ok" }
  /** Its scheduler hasn't finished a run for too long (`sinceMs` null = never). */
  | { state: "late"; sinceMs: number | null }
  /** Running on time, but the last run had steps that failed. */
  | { state: "failing"; steps: string[]; streak: number }
  /** A non-critical job nothing has ever called: not scheduled, nothing to worry about. */
  | { state: "unscheduled" };

export function cronHealth(def: CronJobDef, hb: HeartbeatFacts | null, now: Date): CronHealth {
  const last = hb?.lastScheduledAt ?? null;
  if (!last) {
    // A job only ever run from the backup or the admin button still has no scheduler.
    return def.critical || hb?.lastStartedAt ? { state: "late", sinceMs: null } : { state: "unscheduled" };
  }
  const sinceMs = now.getTime() - last.getTime();
  if (sinceMs > def.lateAfterMs) return { state: "late", sinceMs };
  if (hb && hb.lastFailures.length > 0) return { state: "failing", steps: hb.lastFailures, streak: hb.failStreak };
  return { state: "ok" };
}

/** A run is in progress (its lease hasn't run out). */
export function isRunning(hb: Pick<HeartbeatFacts, "lockedUntil"> | null, now: Date) {
  return !!hb?.lockedUntil && hb.lockedUntil.getTime() > now.getTime();
}

/** The admins heard about the current problem recently enough. */
export function alertedRecently(alertedAt: Date | null, now: Date) {
  return !!alertedAt && now.getTime() - alertedAt.getTime() < REALERT_MS;
}

export type AlertKind = "late" | "failing" | "recovered";

/**
 * After a run finished: what to tell the admins. `failStreak` already counts
 * this run. Only a scheduler run can close a problem: a backup run that went
 * fine doesn't mean cron-job.org is calling again.
 */
export function alertAfterRun(
  def: CronJobDef,
  run: { source: CronSource; failures: string[]; failStreak: number; alertedAt: Date | null },
  now: Date,
): AlertKind | null {
  if (!def.critical) return null;
  if (run.failures.length > 0) {
    return run.failStreak >= FAIL_ALERT_STREAK && !alertedRecently(run.alertedAt, now) ? "failing" : null;
  }
  return run.alertedAt && run.source === "scheduler" ? "recovered" : null;
}

/** The daily watchdog: run a late critical job itself, and say so (once a day at most). */
export function watchdogPlan(def: CronJobDef, hb: HeartbeatFacts | null, now: Date) {
  const health = cronHealth(def, hb, now);
  const late = def.critical && health.state === "late";
  return {
    health,
    runBackup: late && !isRunning(hb, now),
    alert: late && !alertedRecently(hb?.alertedAt ?? null, now),
  };
}

/** "٣ ساعات", "يومين", "١٢ ساعة" — Egyptian counting for alert text. */
export function arDuration(ms: number) {
  const n = (value: number) => numberFormat().format(value);
  const count = (value: number, [one, two, few, many]: [string, string, string, string]) =>
    value === 1 ? one : value === 2 ? two : value <= 10 ? `${n(value)} ${few}` : `${n(value)} ${many}`;
  const minutes = Math.max(1, Math.round(ms / MINUTE));
  if (minutes < 60) return count(minutes, ["دقيقة", "دقيقتين", "دقايق", "دقيقة"]);
  const hours = Math.round(ms / HOUR);
  if (hours < 48) return count(hours, ["ساعة", "ساعتين", "ساعات", "ساعة"]);
  return count(Math.round(ms / DAY), ["يوم", "يومين", "أيام", "يوم"]);
}

export type AlertMessage = { subject: string; heading: string; lines: string[] };

/** The text the admins get, for Telegram and email alike. */
export function alertMessage(
  def: CronJobDef,
  kind: AlertKind,
  facts: { sinceMs?: number | null; steps?: string[]; streak?: number; backup?: boolean },
): AlertMessage {
  if (kind === "recovered") {
    return {
      subject: `✅ ${def.label} رجع يشتغل`,
      heading: `${def.label} رجع يشتغل طبيعي`,
      lines: ["آخر تشغيلة من الجدولة خلصت وكل الخطوات تمام."],
    };
  }
  if (kind === "failing") {
    const steps = (facts.steps ?? []).map(stepLabel).join("، ");
    return {
      subject: `⚠️ ${def.label}: خطوات بتقع`,
      heading: `${def.label} شغال بس فيه خطوات بتقع`,
      lines: [
        `آخر ${numberFormat().format(facts.streak ?? FAIL_ALERT_STREAK)} تشغيلات ورا بعض وقع فيهم: ${steps}.`,
        "باقي الخطوات اشتغلت. تفاصيل الخطأ في لوحة الأدمن وفي logs بتاعة Vercel.",
      ],
    };
  }
  const since = facts.sinceMs == null ? "مااشتغلش ولا مرة من الجدولة" : `مااشتغلش من ${arDuration(facts.sinceMs)}`;
  return {
    subject: `⚠️ ${def.label} واقف`,
    heading: `${def.label} ${since}`,
    lines: [
      `${def.what} طول ما هو واقف، ده كله مش بيحصل.`,
      `راجع الـ job على cron-job.org: لازم ينادي /api/cron/${def.key} ${def.every} ومعاه Authorization: Bearer CRON_SECRET.`,
      facts.backup
        ? "الاحتياطي اليومي هيشغّله دلوقتي، بس ده مرة في اليوم بس، فلازم الجدولة نفسها تتصلّح."
        : "تقدر تشغّله بإيدك من لوحة الأدمن لحد ما الجدولة تتصلّح.",
    ],
  };
}
