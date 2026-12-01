import { describe, expect, it } from "vitest";

import { paysTrialEarly, type PlanQuoteStore } from "./plan-quote";

const NOW = new Date("2026-12-01T16:00:00Z");
const TRIAL_END = new Date("2026-12-04T14:00:00Z");

const trialStore = (over: Partial<PlanQuoteStore & { autoRenew: boolean }> = {}) => ({
  balance: 49900,
  monthlyPrice: 49900,
  billingCycle: "MONTHLY" as const,
  planId: "growth",
  subscriptionStatus: "ACTIVE" as const,
  subscriptionEndsAt: TRIAL_END,
  trialEndDate: TRIAL_END,
  autoRenew: true,
  ...over,
});

describe("paysTrialEarly", () => {
  it("pays the first period when a trial store's balance covers it", () => {
    expect(paysTrialEarly(trialStore(), 49900, NOW)).toBe(true);
  });

  it("waits while the balance is short", () => {
    expect(paysTrialEarly(trialStore({ balance: 49899 }), 49900, NOW)).toBe(false);
  });

  it("never charges with auto-renew off", () => {
    expect(paysTrialEarly(trialStore({ autoRenew: false }), 49900, NOW)).toBe(false);
  });

  it("leaves a running paid period alone", () => {
    expect(paysTrialEarly(trialStore({ subscriptionEndsAt: new Date("2027-01-04T14:00:00Z") }), 49900, NOW)).toBe(false);
  });

  it("leaves a trial that already ended to the renewal sweep", () => {
    expect(paysTrialEarly(trialStore(), 49900, new Date("2026-12-05T00:00:00Z"))).toBe(false);
  });

  it("ignores a free price", () => {
    expect(paysTrialEarly(trialStore(), 0, NOW)).toBe(false);
  });
});
