import Link from "next/link";
import { ChevronLeft, Users } from "lucide-react";
import { Card, StatusText, Unavailable } from "@/components/saas-page";
import { CopyButton } from "@/components/sales/copy-button";
import { MonthBars } from "@/components/sales/month-bars";
import { Monogram } from "@/components/sales/sales-summary";
import { TierTag } from "@/components/sales/tier";
import { buildReferralLink } from "@/lib/sales/attribution";
import { fmtMoney, fmtNum, fmtPct } from "@/lib/sales/format";
import type { MonthlyTrend, SalesSummary, listSalesReps } from "@/lib/sales/queries";
import { cn } from "@/lib/utils";
import { CreateRepDialog } from "./sales-dialogs";
import { tr } from "@/lib/i18n/dashboard";

type Rep = Awaited<ReturnType<typeof listSalesReps>>[number] & { payable: number };

/* ── Team commissions, month by month ─────────────────────────────────────── */

export function TeamTrendCard({ trend, title = tr("عمولات الفريق"), className }: { trend: MonthlyTrend; title?: string; className?: string }) {
  const total = trend.reduce((s, t) => s + t.commissions, 0);
  const average = total / Math.max(trend.length, 1);
  return (
    <Card title={title} subtitle={tr("آخر {0} شهور، حسب شهر دفع العميل", fmtNum(trend.length))} className={className}>
      <div className="px-5 pb-5">
        <p className="text-[34px] leading-[41px] font-bold tabular-nums">{fmtMoney(total)}</p>
        <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <span aria-hidden className="w-4 border-t border-dashed border-(--sys-gray)" />
          {tr("متوسط {0} في الشهر", fmtMoney(Math.round(average)))}
        </p>
        <div className="mt-6">
          <MonthBars trend={trend} />
        </div>
      </div>
    </Card>
  );
}

/* ── Funnel: signed up → paid → still eligible ────────────────────────────── */

export function TeamFunnelCard({ summary, className }: { summary: SalesSummary; className?: string }) {
  const base = Math.max(summary.signups, 1);
  const stages = [
    { label: tr("سجّلوا من روابط الفريق"), value: summary.signups, fill: "bg-primary/35", note: null },
    { label: tr("دفعوا أول اشتراك"), value: summary.acquired, fill: "bg-primary/65", note: tr("{0} من التسجيلات", fmtPct(summary.conversionRate)) },
    {
      label: tr("مؤهلين دلوقتي"),
      value: summary.eligible,
      fill: "bg-primary",
      note: summary.expired > 0 ? tr("{0} خلصت أهليتهم", fmtNum(summary.expired)) : null,
    },
  ];
  return (
    <Card title={tr("رحلة العملاء")} subtitle={tr("من أول تسجيل لحد الدفع — من أول يوم")} className={className}>
      <ol className="space-y-4 px-5 pb-5">
        {stages.map((stage, i) => (
          <li key={stage.label}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="text-[15px]">{stage.label}</span>
              <span className="text-[22px] leading-7 font-bold tabular-nums">{fmtNum(stage.value)}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-(--fill-3)">
              {stage.value > 0 && (
                <div
                  className={cn("apple-grow-x h-full rounded-full", stage.fill)}
                  style={{ width: `${Math.max(3, (stage.value / base) * 100)}%`, animationDelay: `${i * 90}ms` }}
                />
              )}
            </div>
            {stage.note && <p className="mt-1 text-[12px] text-muted-foreground">{stage.note}</p>}
          </li>
        ))}
      </ol>
    </Card>
  );
}

/* ── The team: one row per rep, best earners first ────────────────────────── */

const earnedOf = (rep: Rep) => rep.acquisitionCommissions + rep.renewalCommissions + rep.bonusCommissions;

export function RepsCard({ reps, campaign }: { reps: Rep[]; campaign: { name: string; seatsLeft: number } | null }) {
  const active = reps.filter((r) => r.status === "ACTIVE").length;
  const disabled = reps.length - active;
  const sorted = [...reps].sort((a, b) => Number(a.status === "DISABLED") - Number(b.status === "DISABLED") || earnedOf(b) - earnedOf(a));

  return (
    <Card
      id="reps"
      title={tr("المندوبين")}
      subtitle={
        reps.length === 0
          ? tr("كل مندوب ليه رابط إحالة للتجار، وكل تاجر يسجل منه بيتنسب له.")
          : tr("{0} نشط{1} — الأعلى عمولات الأول", fmtNum(active), disabled ? tr(" · {0} موقوف", fmtNum(disabled)) : "")
      }
      action={reps.length > 0 && <CreateRepDialog campaign={campaign} />}
    >
      {reps.length === 0 ? (
        <Unavailable
          icon={Users}
          title={tr("مفيش مندوبين لسه")}
          description={tr("ضيف أول مندوب، وبعدها ابعتله رابط الدخول من صفحته.")}
          action={<CreateRepDialog campaign={campaign} />}
          className="py-12"
        />
      ) : (
        <ul className="apple-rows pb-2 [--row-inset:72px]">
          {sorted.map((rep) => {
            const name = rep.user.name ?? rep.user.email;
            const off = rep.status === "DISABLED";
            return (
              <li key={rep.id} className="relative flex items-center gap-3 px-5 py-3 transition-colors hover:bg-(--fill-3)/50">
                <Monogram name={name} muted={off} />

                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <Link
                      href={`/admin/sales/reps/${rep.id}`}
                      className="truncate text-[15px] font-semibold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                    >
                      {name}
                    </Link>
                    {off && (
                      <StatusText tone="danger" className="text-[12px]">
                        {tr("موقوف")}
                      </StatusText>
                    )}
                  </div>
                  <p dir="ltr" className="truncate text-start text-[13px] text-muted-foreground">
                    {rep.user.email}
                  </p>
                </div>

                <div className="hidden w-28 shrink-0 md:block">
                  <TierTag tier={rep.level} compact />
                </div>

                <div className="hidden w-36 shrink-0 lg:block">
                  <p className="text-[15px] tabular-nums">
                    <span className="font-semibold">{fmtNum(rep.eligible)}</span> {tr("مؤهل")}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground tabular-nums">
                    {tr("{0} دفعوا · {1} سجّلوا", fmtNum(rep.acquired), fmtNum(rep.signups))}
                  </p>
                </div>

                <div className="hidden w-20 shrink-0 xl:block">
                  <p className="text-[15px] font-semibold tabular-nums">{fmtPct(rep.conversionRate)}</p>
                  <p className="text-[12px] text-muted-foreground">{tr("تحويل")}</p>
                </div>

                <div className="shrink-0 text-end sm:w-32">
                  <p className="text-[15px] font-semibold tabular-nums">{fmtMoney(earnedOf(rep))}</p>
                  <p className="truncate text-[12px] text-muted-foreground tabular-nums">
                    {rep.payable > 0 ? (
                      <span className="text-foreground/80">{tr("مستحق {0}", fmtMoney(rep.payable))}</span>
                    ) : (
                      tr("إيراد {0}", fmtMoney(rep.revenueNet))
                    )}
                  </p>
                </div>

                {rep.user.referralCode ? (
                  <CopyButton value={buildReferralLink(rep.user.referralCode)} label={tr("نسخ رابط إحالة {0}", name)} iconOnly className="hidden sm:inline-flex" />
                ) : (
                  <span aria-hidden className="hidden size-9 sm:block" />
                )}
                <ChevronLeft aria-hidden className="size-4 shrink-0 text-(--label-3) ltr:-scale-x-100" strokeWidth={2.2} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
