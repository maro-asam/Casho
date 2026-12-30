import type { getAllActivePlans } from "@/lib/entitlements";
import { lazyIntl, tr, trv } from "@/lib/i18n/dashboard";
export type Cycle = "MONTHLY" | "YEARLY";

export type PlanFeatureForUI = {
  key: string;
  name: string;
  unit: string | null;
  enabled: boolean;
  isUnlimited: boolean;
  limitValue: number | null;
};

export type PlanForUI = {
  id: string;
  key: string;
  slug: string;
  name: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  originalMonthlyPrice: number | null;
  originalYearlyPrice: number | null;
  sortOrder: number;
  features: PlanFeatureForUI[];
};

/** The DB's active plans as the plan cards and the comparison read them. */
export const toPlansForUI = (plans: Awaited<ReturnType<typeof getAllActivePlans>>): PlanForUI[] =>
  plans.map((plan) => ({
    id: plan.id,
    key: plan.key,
    slug: plan.slug,
    // Plan/feature names live in the DB in Arabic; shown in the dashboard language.
    name: trv(plan.name),
    description: trv(plan.description),
    monthlyPrice: plan.monthlyPrice,
    yearlyPrice: plan.yearlyPrice,
    originalMonthlyPrice: plan.originalMonthlyPrice,
    originalYearlyPrice: plan.originalYearlyPrice,
    sortOrder: plan.sortOrder,
    features: plan.planFeatures
      .filter((pf) => pf.feature.isActive)
      .sort((a, b) => a.feature.sortOrder - b.feature.sortOrder)
      .map((pf) => ({
        key: pf.feature.key,
        name: trv(pf.feature.name),
        unit: trv(pf.feature.unit),
        enabled: pf.enabled,
        isUnlimited: pf.isUnlimited,
        limitValue: pf.limitValue,
      })),
  }));

export const nf = lazyIntl.number();

export function featureValueLabel(feature: PlanFeatureForUI) {
  if (!feature.enabled) return null;
  if (feature.isUnlimited) return tr("غير محدود");
  if (feature.limitValue !== null) return `${nf.format(feature.limitValue)} ${feature.unit ?? ""}`.trim();
  return null;
}

export const priceOf = (plan: PlanForUI, cycle: Cycle) => (cycle === "YEARLY" ? plan.yearlyPrice : plan.monthlyPrice);

/** Yearly saving vs paying monthly for 12 months, piasters (≤0 = no saving). */
export const yearlySaving = (plan: PlanForUI) => plan.monthlyPrice * 12 - plan.yearlyPrice;
