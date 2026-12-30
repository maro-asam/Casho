/**
 * Onboarding's plan step, pure: which plan is recommended (from the need asked
 * at signup), which one the step opens on, and what sets each plan apart.
 * Prices, limits and features always come from the plans in the DB.
 */
import { FEATURE_KEYS, PLAN_KEYS, type FeatureKey, type PlanTierKey } from "@/lib/entitlements/feature-keys";
import type { SignupPlan } from "./plan-cookie";
import { readSignupNeed, type SignupNeed } from "./signup-need";

type Feature = { key: string; enabled: boolean; isUnlimited: boolean; limitValue: number | null };
type Plan<F extends Feature = Feature> = { id: string; key: string; slug: string; monthlyPrice: number; sortOrder: number; features: F[] };

type Rule = { plan: PlanTierKey; reason: string; needs: FeatureKey[] | "cheapest" };

/** `reason` is shown only while the plan really has the features it names (or really is the cheapest). */
const RULES: Record<SignupNeed, Rule> = {
  STARTING: { plan: PLAN_KEYS.SILVER, reason: "أوفر بداية، وتقدر تكبّرها بعدين", needs: "cheapest" },
  EXPLORING: { plan: PLAN_KEYS.SILVER, reason: "أوفر بداية، وتقدر تكبّرها بعدين", needs: "cheapest" },
  BRAND_NO_WEBSITE: { plan: PLAN_KEYS.GOLD, reason: "دومين باسمك واسترجاع السلات المتروكة", needs: [FEATURE_KEYS.CUSTOM_DOMAIN, FEATURE_KEYS.ABANDONED_CART] },
  MIGRATING: { plan: PLAN_KEYS.GOLD, reason: "تقدر تربط الدومين بتاعك", needs: [FEATURE_KEYS.CUSTOM_DOMAIN] },
  PHYSICAL_SHOP: { plan: PLAN_KEYS.PLATINUM, reason: "الكاشير موجود في الباقة دي", needs: [FEATURE_KEYS.POS] },
};

const has = (plan: Plan, key: string) => plan.features.some((f) => f.key === key && f.enabled);

/** `plans`: the active plans, cheapest tier first. Null only when there are none. */
export function recommendPlan(need: string | null | undefined, plans: Plan[]): { planId: string; reason: string | null } | null {
  const entry = plans[0];
  if (!entry) return null;
  const key = readSignupNeed(need);
  const rule = key && RULES[key];
  const plan = rule ? plans.find((p) => p.key === rule.plan) : undefined;
  if (!rule || !plan) return { planId: entry.id, reason: null };
  const holds = rule.needs === "cheapest" ? plans.every((p) => plan.monthlyPrice <= p.monthlyPrice) : rule.needs.every((f) => has(plan, f));
  return { planId: plan.id, reason: holds ? rule.reason : null };
}

/** The plan and cycle the step opens on: one picked before (pricing page, an earlier visit) wins over the recommendation. */
export function openingPlan(picked: SignupPlan | null, need: string | null | undefined, plans: Plan[]): { planId: string; cycle: "MONTHLY" | "YEARLY" } | null {
  const chosen = picked && plans.find((p) => p.slug === picked.slug);
  if (chosen) return { planId: chosen.id, cycle: picked.cycle };
  const recommended = recommendPlan(need, plans);
  return recommended && { planId: recommended.planId, cycle: "MONTHLY" };
}

const MAX_HIGHLIGHTS = 5;

/**
 * What a plan adds to the one before it: its new features first, then the
 * limits it raises. The first plan (or one that drops something the plan
 * before has, so "everything in it, plus" would be untrue) lists its own.
 */
export function planHighlights<F extends Feature>(plans: Plan<F>[], index: number): { basedOn: number | null; items: F[] } {
  const own = plans[index].features.filter((f) => f.enabled);
  const prev = plans[index - 1];
  if (!prev || prev.features.some((f) => f.enabled && !own.some((o) => o.key === f.key))) {
    return { basedOn: null, items: own.slice(0, MAX_HIGHLIGHTS) };
  }
  const before = (f: F) => prev.features.find((p) => p.key === f.key && p.enabled);
  const added = own.filter((f) => !before(f));
  const raised = own.filter((f) => {
    const b = before(f);
    return b && !b.isUnlimited && (f.isUnlimited || (f.limitValue ?? 0) > (b.limitValue ?? 0));
  });
  return { basedOn: index - 1, items: [...added, ...raised].slice(0, MAX_HIGHLIGHTS) };
}
