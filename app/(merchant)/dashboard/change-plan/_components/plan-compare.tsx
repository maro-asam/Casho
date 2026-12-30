import { Check } from "lucide-react";

import { TierGlyph } from "@/components/plans/tier-glyph";
import { formatMoney } from "@/lib/balance-ui/meta";
import { tr } from "@/lib/i18n/dashboard";
import { cn } from "@/lib/utils";
import { featureValueLabel, priceOf, type Cycle, type PlanForUI } from "./plan-types";

/** Every feature, every plan, one table. Scrolls sideways inside its container on phones. */
export function PlanCompareTable({
  plans,
  currentPlanId,
  cycle = "MONTHLY",
  labelledBy,
}: {
  plans: PlanForUI[];
  currentPlanId?: string | null;
  cycle?: Cycle;
  labelledBy: string;
}) {
  const cols = { gridTemplateColumns: `minmax(10rem,1.4fr) repeat(${plans.length}, minmax(6.5rem,1fr))` };
  return (
    <div className="min-w-[560px]" role="table" aria-labelledby={labelledBy}>
      <div role="row" className="sticky top-0 grid items-end bg-card px-5 pt-6 pb-4" style={cols}>
        <span role="columnheader" className="sr-only">
          {tr("الميزة")}
        </span>
        {plans.map((p) => (
          <div role="columnheader" key={p.id} className="flex flex-col items-center gap-2 text-center">
            <TierGlyph tier={p.key} size="sm" />
            <span className="text-[15px] font-semibold">{p.name}</span>
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {formatMoney(priceOf(p, cycle))} / {cycle === "YEARLY" ? tr("سنة") : tr("شهر")}
            </span>
            <span className={cn("h-4 text-[12px] font-semibold", p.id === currentPlanId ? "text-primary" : "")}>
              {p.id === currentPlanId ? tr("باقتك") : ""}
            </span>
          </div>
        ))}
      </div>
      <div className="apple-rows border-t-[0.5px] border-border pb-2 [--row-inset:20px]">
        {plans[0].features.map((f) => (
          <div role="row" key={f.key} className="grid min-h-12 items-center px-5 py-2.5" style={cols}>
            <span role="rowheader" className="text-[15px]">
              {f.name}
            </span>
            {plans.map((p) => {
              const pf = p.features.find((x) => x.key === f.key);
              const value = pf ? featureValueLabel(pf) : null;
              return (
                <span role="cell" key={p.id} className="text-center text-[15px]">
                  {!pf?.enabled ? (
                    <span className="text-(--label-3)" aria-label={tr("مش متاح")}>
                      —
                    </span>
                  ) : value ? (
                    <span className="tabular-nums">{value}</span>
                  ) : (
                    <Check className="mx-auto size-[18px] text-primary" strokeWidth={2.6} aria-label={tr("متاح")} />
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
