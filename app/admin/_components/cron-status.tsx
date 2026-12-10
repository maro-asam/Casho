import { Play } from "lucide-react";
import type { Prisma } from "@prisma/client";

import { StatusText, type PillTone } from "@/components/saas-page";
import { RunCronJobAction } from "@/actions/admin/cron.actions";
import { arDuration, stepLabel, type CronHealth, type CronJobDef } from "@/lib/cron/jobs";
import type { loadCronStatus } from "@/lib/cron/heartbeat";
import { fmtRelative } from "../_lib/format";
import { ActionButton } from "./action-button";
import { numberFormat, tr } from "@/lib/i18n/dashboard";

export type CronStatus = NonNullable<Awaited<ReturnType<typeof loadCronStatus>>>;

const SOURCE_LABEL: Record<string, string> = { get scheduler() { return tr("الجدولة"); }, get backup() { return tr("الاحتياطي اليومي"); }, get admin() { return tr("زرار الأدمن"); } };

export function healthMeta(def: CronJobDef, health: CronHealth): { label: string; tone: PillTone } {
  switch (health.state) {
    case "ok":
      return { label: tr("شغال"), tone: "success" };
    case "failing":
      return { label: tr("فيه خطوات بتقع"), tone: "warning" };
    case "unscheduled":
      return { label: tr("مش متجدولة"), tone: "neutral" };
    case "late":
      return {
        label: health.sinceMs == null ? tr("مااشتغلش من الجدولة") : tr("واقف من {0}", arDuration(health.sinceMs)),
        tone: def.critical ? "danger" : "warning",
      };
  }
}

/** The error each failed step left in the last run's result. */
function stepErrors(result: Prisma.JsonValue | null, steps: string[]) {
  const record = result && typeof result === "object" && !Array.isArray(result) ? (result as Record<string, unknown>) : {};
  return steps.map((key) => {
    const value = record[key];
    const error = value && typeof value === "object" && "error" in value ? String((value as { error: unknown }).error) : null;
    return { key, error };
  });
}

const seconds = (ms: number) => numberFormat({ maximumFractionDigits: 1 }).format(ms / 1000);

/** "المهام المجدولة" on the admin overview: every job's last run, and a run-now button for the critical one. */
export function CronStatusCard({ status, now }: { status: CronStatus; now: Date }) {
  return (
    <section id="cron" aria-labelledby="cron-title" className="apple-card scroll-mt-24 overflow-hidden">
      <div className="space-y-0.5 px-5 pt-5 pb-2">
        <h2 id="cron-title" className="text-[17px] leading-[22px] font-semibold">
          {tr("المهام المجدولة")}
        </h2>
        <p className="text-[13px] leading-[18px] text-muted-foreground">
          {tr("المهام دي بيناديها cron-job.org. لو التجديد وقف، الاحتياطي اليومي على Vercel بيبعت تنبيه على تيليجرام والإيميل ويشغّله. {0}", status.watchdogAt ? tr("آخر فحص للاحتياطي {0}.", fmtRelative(status.watchdogAt, now)) : tr("الاحتياطي لسه ماشتغلش ولا مرة."))}
        </p>
      </div>
      <ul className="apple-rows pb-2 [--row-inset:20px]">
        {status.jobs.map(({ def, hb, health, running }) => {
          const meta = healthMeta(def, health);
          const failed = hb && hb.lastFailures.length > 0 ? stepErrors(hb.lastResult, hb.lastFailures) : [];
          const otherSource = hb?.lastSource && hb.lastSource !== "scheduler" && hb.lastFinishedAt;
          return (
            <li key={def.key} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-start sm:gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-[15px] font-semibold">{def.label}</span>
                  <StatusText tone={meta.tone}>{meta.label}</StatusText>
                  {running && <span className="text-[13px] text-muted-foreground">{tr("شغالة دلوقتي…")}</span>}
                </div>
                <p className="text-[13px] leading-[18px] text-muted-foreground">
                  {def.what} <span className="whitespace-nowrap">({def.every})</span>
                </p>
                <p className="text-[13px] leading-[18px] text-foreground/80">
                  {hb?.lastScheduledAt ? tr("آخر تشغيلة من الجدولة {0}", fmtRelative(hb.lastScheduledAt, now)) : tr("مفيش تشغيلة من الجدولة اتسجلت")}
                  {hb?.lastDurationMs != null && tr(" · آخر واحدة خدت {0} ث", seconds(hb.lastDurationMs))}
                  {otherSource && tr(" · آخر تشغيلة كانت من {0} {1}", SOURCE_LABEL[hb.lastSource!] ?? hb.lastSource, fmtRelative(hb.lastFinishedAt, now))}
                </p>
                {failed.length > 0 && (
                  <ul className="space-y-0.5 text-[13px] leading-[18px] text-rose-700 dark:text-rose-400">
                    {failed.map((step) => (
                      <li key={step.key}>
                        {tr("وقعت:")} {stepLabel(step.key)}
                        {step.error && (
                          <span className="text-muted-foreground">
                            {" — "}
                            <bdi>{step.error}</bdi>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {def.critical && (
                <ActionButton action={RunCronJobAction.bind(null, def.key)} disabled={running} className="shrink-0 self-start">
                  <Play className="size-3.5" />
                  {tr("شغّله دلوقتي")}
                </ActionButton>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
