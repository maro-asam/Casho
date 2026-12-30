"use client";

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";

import { PlanCompareTable } from "@/app/(merchant)/dashboard/change-plan/_components/plan-compare";
import { featureValueLabel, priceOf, yearlySaving, type Cycle, type PlanForUI } from "@/app/(merchant)/dashboard/change-plan/_components/plan-types";
import { TierGlyph } from "@/components/plans/tier-glyph";
import { SegmentedButtons, appleButton } from "@/components/saas-page";
import { radioKeys, radioTabIndex } from "@/components/saas-page/radio-keys";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatMoney } from "@/lib/balance-ui/meta";
import { lazyIntl, tdir, tr, trv } from "@/lib/i18n/dashboard";
import { planHighlights } from "@/lib/onboarding/plan-choice";
import { cn } from "@/lib/utils";

const df = lazyIntl.date({ timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long" });
const nf = lazyIntl.number();

type Props = {
  plans: PlanForUI[];
  planId: string | null;
  setPlanId: (id: string) => void;
  cycle: Cycle;
  setCycle: (cycle: Cycle) => void;
  /** From the need asked at signup; the reason is null when there's nothing true to say. */
  recommendation: { planId: string; reason: string | null } | null;
  trialDays: number;
  /** ISO; null when the trial is already over. */
  trialEndsAt: string | null;
};

/** What the merchant will pay for after the trial. Nothing is charged or locked here. */
export function PlanStep({ plans, planId, setPlanId, cycle, setCycle, recommendation, trialDays, trialEndsAt }: Props) {
  const [comparing, setComparing] = useState(false);
  const yearly = cycle === "YEARLY";
  const bestSaving = Math.max(0, ...plans.map((p) => Math.round((yearlySaving(p) / (p.monthlyPrice * 12 || 1)) * 100)));

  return (
    <>
      <div className="mb-6 space-y-3">
        <h1 className="text-[30px] leading-[1.2] font-bold text-balance sm:text-[34px]">{tr("اختار الباقة المناسبة ليك")}</h1>
        {trialEndsAt && (
          <p className="flex items-start gap-3 rounded-[16px] bg-(--sys-green)/12 p-4 text-[17px] leading-7 font-semibold">
            <Sparkles aria-hidden className="mt-1 size-5 shrink-0 text-(--sys-green)" />
            {tr("أول {0} أيام كل المميزات مفتوحة ليك، مهما كانت الباقة اللي هتختارها.", nf.format(trialDays))}
          </p>
        )}
        <p className="text-[15px] leading-6 text-muted-foreground">
          {trialEndsAt
            ? tr("مش هتدفع حاجة دلوقتي. بعد التجربة هتشتغل على الباقة اللي اخترتها، وتقدر تغيّرها في أي وقت.")
            : tr("مش هتدفع حاجة دلوقتي، وتقدر تغيّر الباقة في أي وقت.")}
        </p>
      </div>

      <div className="mb-4 flex justify-center">
        <SegmentedButtons
          label={tr("دورة الدفع")}
          value={cycle}
          onChange={setCycle}
          className="[&_button]:h-9 [&_button]:px-4"
          options={[
            ["MONTHLY", tr("شهري")],
            [
              "YEARLY",
              <>
                {tr("سنوي")}
                {bestSaving > 0 && <span className="text-[12px] font-semibold text-(--sys-green)">{tr("وفّر لحد {0}٪", bestSaving)}</span>}
              </>,
            ],
          ]}
        />
      </div>

      <div role="radiogroup" aria-label={tr("الباقة")} aria-required onKeyDown={radioKeys} className="space-y-3">
        {plans.map((plan, i) => {
          const active = plan.id === planId;
          const price = priceOf(plan, cycle);
          const original = yearly ? plan.originalYearlyPrice : plan.originalMonthlyPrice;
          const recommended = recommendation?.planId === plan.id && !!recommendation.reason;
          const { basedOn, items } = planHighlights(plans, i);
          return (
            <button
              key={plan.id}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={radioTabIndex(active, planId !== null, i)}
              onClick={() => setPlanId(plan.id)}
              className={cn(
                "apple-card apple-press block w-full p-4 text-start transition-shadow duration-200 ease-(--ease-apple) focus-visible:outline-none",
                active
                  ? "ring-[2.5px] ring-primary focus-visible:ring-4"
                  : "ring-1 ring-transparent hover:ring-foreground/10 focus-visible:ring-2 focus-visible:ring-primary/50",
              )}
            >
              {recommended && (
                <span className="mb-3 block text-[13px] leading-5">
                  <span className="font-semibold text-primary">{tr("مقترحة ليك")}</span>
                  <span className="text-muted-foreground"> · {trv(recommendation.reason)}</span>
                </span>
              )}
              <span className="flex items-center gap-3">
                <TierGlyph tier={plan.key} />
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-[20px] leading-7 font-bold">{plan.name}</span>
                  <span className="whitespace-nowrap">
                    {original !== null && original > price && (
                      <s className="me-1.5 text-[13px] text-muted-foreground tabular-nums">
                        <span className="sr-only">{tr("بدل")} </span>
                        {formatMoney(original)}
                      </s>
                    )}
                    <span className="text-[20px] font-bold tabular-nums">{formatMoney(price)}</span>
                    <span className="text-[13px] text-muted-foreground"> / {yearly ? tr("سنة") : tr("شهر")}</span>
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full transition-colors",
                    active ? "bg-primary text-primary-foreground" : "ring-[1.5px] ring-(--label-3) ring-inset",
                  )}
                >
                  {active && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </span>

              {basedOn !== null && <span className="mt-3 block text-[13px] font-semibold text-muted-foreground">{tr("كل اللي في {0}، وكمان:", plans[basedOn].name)}</span>}
              <span className={cn("grid gap-x-4 gap-y-1.5 sm:grid-cols-2", basedOn === null ? "mt-3" : "mt-2")}>
                {items.map((f) => {
                  const value = featureValueLabel(f);
                  return (
                    <span key={f.key} className="flex items-start gap-2 text-[15px] leading-5">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.6} />
                      <span>
                        {f.name}
                        {value && <span className="text-muted-foreground"> · {value}</span>}
                      </span>
                    </span>
                  );
                })}
              </span>

              {active && (
                <span className="mt-4 block rounded-[12px] bg-primary/8 px-3.5 py-2.5 text-[15px] leading-6 font-semibold">
                  {trialEndsAt
                    ? tr("أول دفعة: {0} يوم {1}", formatMoney(price), df.format(new Date(trialEndsAt)))
                    : tr("أول دفعة: {0} لما تفعّل المتجر", formatMoney(price))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button type="button" onClick={() => setComparing(true)} className={cn(appleButton.plain, "mx-auto mt-3 flex h-11 text-[15px]")}>
        {tr("شوف كل المميزات")}
      </button>

      <Dialog open={comparing} onOpenChange={setComparing}>
        <DialogContent dir={tdir()} className="apple-ui bg-card text-foreground max-h-[88vh] grid-rows-[auto_minmax(0,1fr)] gap-4 p-0 pt-6 sm:max-w-3xl">
          <DialogHeader className="px-6">
            <DialogTitle>
              <span id="onboarding-compare">{tr("قارن كل المميزات")}</span>
            </DialogTitle>
            <DialogDescription>{tr("ده اللي هيفضل معاك بعد التجربة في كل باقة.")}</DialogDescription>
          </DialogHeader>
          <div className="overflow-auto">
            <PlanCompareTable plans={plans} cycle={cycle} labelledBy="onboarding-compare" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
