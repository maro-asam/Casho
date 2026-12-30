import { describe, expect, it } from "vitest";
import { openingPlan, planHighlights, recommendPlan } from "./plan-choice";
import { readSignupPlan, signupPlanValue } from "./plan-cookie";

const f = (key: string, enabled: boolean, limitValue: number | null = null, isUnlimited = false) => ({ key, enabled, limitValue, isUnlimited });
const plan = (key: string, slug: string, monthlyPrice: number, sortOrder: number, features: ReturnType<typeof f>[]) => ({ id: slug, key, slug, monthlyPrice, sortOrder, features });

const STARTER = plan("SILVER", "starter", 300, 1, [f("discount_codes", true, 3), f("custom_domain", false), f("abandoned_cart", false), f("pos", false), f("seo", true, null, true)]);
const GROWTH = plan("GOLD", "growth", 500, 2, [f("discount_codes", true, 10), f("custom_domain", true), f("abandoned_cart", true), f("pos", false), f("seo", true, null, true)]);
const SCALE = plan("PLATINUM", "scale", 700, 3, [f("discount_codes", true, null, true), f("custom_domain", true), f("abandoned_cart", true), f("pos", true), f("seo", true, null, true)]);
const PLANS = [STARTER, GROWTH, SCALE];

describe("recommended plan", () => {
  it.each([
    ["STARTING", "starter", "أوفر بداية، وتقدر تكبّرها بعدين"],
    ["EXPLORING", "starter", "أوفر بداية، وتقدر تكبّرها بعدين"],
    ["BRAND_NO_WEBSITE", "growth", "دومين باسمك واسترجاع السلات المتروكة"],
    ["MIGRATING", "growth", "تقدر تربط الدومين بتاعك"],
    ["PHYSICAL_SHOP", "scale", "الكاشير موجود في الباقة دي"],
    [null, "starter", null],
    ["GARBAGE", "starter", null],
  ])("%s → %s", (need, planId, reason) => {
    expect(recommendPlan(need, PLANS)).toEqual({ planId, reason });
  });

  it("never claims what the plan doesn't have", () => {
    const noCart = { ...GROWTH, features: GROWTH.features.map((x) => (x.key === "abandoned_cart" ? { ...x, enabled: false } : x)) };
    expect(recommendPlan("BRAND_NO_WEBSITE", [STARTER, noCart, SCALE])).toEqual({ planId: "growth", reason: null });
    expect(recommendPlan("STARTING", [{ ...STARTER, monthlyPrice: 900 }, GROWTH])).toEqual({ planId: "starter", reason: null });
  });

  it("falls back to the entry plan when the tier isn't on sale", () => {
    expect(recommendPlan("PHYSICAL_SHOP", [STARTER, GROWTH])).toEqual({ planId: "starter", reason: null });
    expect(recommendPlan("STARTING", [])).toBeNull();
  });
});

describe("the plan the step opens on", () => {
  it("a plan picked on the pricing page wins, with its cycle", () => {
    expect(openingPlan(readSignupPlan(signupPlanValue("growth", "yearly")), "PHYSICAL_SHOP", PLANS)).toEqual({ planId: "growth", cycle: "YEARLY" });
  });

  it("an unknown slug falls back to the recommendation", () => {
    expect(openingPlan(readSignupPlan(signupPlanValue("gold-old", "yearly")), "PHYSICAL_SHOP", PLANS)).toEqual({ planId: "scale", cycle: "MONTHLY" });
    expect(openingPlan(null, null, PLANS)).toEqual({ planId: "starter", cycle: "MONTHLY" });
  });
});

describe("plan cookie", () => {
  it("round-trips a slug and cycle, monthly unless said otherwise", () => {
    expect(readSignupPlan(signupPlanValue(" Growth ", "YEARLY"))).toEqual({ slug: "growth", cycle: "YEARLY" });
    expect(readSignupPlan(signupPlanValue("scale", "weekly"))).toEqual({ slug: "scale", cycle: "MONTHLY" });
  });

  it("drops anything that isn't a slug", () => {
    for (const v of [null, undefined, "", "a", "../x", "a b", "x".repeat(40), "a.b"]) expect(signupPlanValue(v, "yearly")).toBeNull();
    expect(readSignupPlan("<script>.yearly")).toBeNull();
  });
});

describe("highlights", () => {
  it("lists what each plan adds: new features first, then raised limits", () => {
    expect(planHighlights(PLANS, 0)).toMatchObject({ basedOn: null, items: [{ key: "discount_codes" }, { key: "seo" }] });
    expect(planHighlights(PLANS, 1).items.map((x) => x.key)).toEqual(["custom_domain", "abandoned_cart", "discount_codes"]);
    expect(planHighlights(PLANS, 2)).toMatchObject({ basedOn: 1, items: [{ key: "pos" }, { key: "discount_codes" }] });
  });

  it("doesn't say 'everything in the plan before' when something was dropped", () => {
    const dropped = { ...GROWTH, features: GROWTH.features.filter((x) => x.key !== "seo") };
    expect(planHighlights([STARTER, dropped], 1).basedOn).toBeNull();
  });
});
