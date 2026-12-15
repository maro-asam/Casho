import { describe, expect, it } from "vitest";
import { billingAllowsActive, billingState, branchPricing, dueForRenewal, needsPayment, nextPeriodStart, periodEnd, stillRetried, type BranchBilling } from "./pricing";

const DAY = 86_400_000;
const now = new Date("2026-12-12T12:00:00Z");
const branch = (over: Partial<BranchBilling> = {}): BranchBilling => ({
  isDefault: false,
  billingStatus: "ACTIVE",
  billingInterval: "MONTHLY",
  paidUntil: new Date(now.getTime() + DAY),
  ...over,
});

describe("branch price", () => {
  it("defaults to a 300 EGP monthly subscription, in piasters", () => {
    expect(branchPricing({})).toEqual({ price: 30000, interval: "MONTHLY" });
  });

  it("reads the price and interval from the environment, ignoring nonsense", () => {
    expect(branchPricing({ BRANCH_PRICE_EGP: "450", BRANCH_BILLING_INTERVAL: "one_time" })).toEqual({ price: 45000, interval: "ONE_TIME" });
    expect(branchPricing({ BRANCH_PRICE_EGP: "-5" }).price).toBe(30000);
    expect(branchPricing({ BRANCH_PRICE_EGP: "abc" }).price).toBe(30000);
    expect(branchPricing({ BRANCH_PRICE_EGP: "0" }).price).toBe(0);
    expect(branchPricing({ BRANCH_BILLING_INTERVAL: "weekly" }).interval).toBe("MONTHLY");
  });

  it("a monthly period ends on the same date next month; a one-time payment never ends", () => {
    expect(periodEnd(now, "MONTHLY")).toEqual(new Date("2027-01-12T12:00:00Z"));
    expect(periodEnd(new Date("2027-01-31T10:00:00Z"), "MONTHLY")).toEqual(new Date("2027-02-28T10:00:00Z"));
    expect(periodEnd(now, "ONE_TIME")).toBeNull();
  });
});

describe("when a branch may run", () => {
  it("free and paid-once branches run; unpaid and stopped ones don't", () => {
    expect(billingAllowsActive(branch({ billingStatus: "FREE", billingInterval: null }), now)).toBe(true);
    expect(billingAllowsActive(branch({ billingInterval: "ONE_TIME", paidUntil: null }), now)).toBe(true);
    expect(billingAllowsActive(branch({ billingStatus: "PENDING_PAYMENT" }), now)).toBe(false);
    expect(billingAllowsActive(branch({ billingStatus: "PAST_DUE" }), now)).toBe(false);
  });

  it("a monthly branch runs only inside its paid month, canceled or not", () => {
    expect(billingAllowsActive(branch(), now)).toBe(true);
    expect(billingAllowsActive(branch({ billingStatus: "CANCELED" }), now)).toBe(true);
    expect(billingAllowsActive(branch({ paidUntil: new Date(now.getTime() - 1) }), now)).toBe(false);
    expect(billingAllowsActive(branch({ billingStatus: "CANCELED", paidUntil: new Date(now.getTime() - 1) }), now)).toBe(false);
  });

  it("needs payment: pending, stopped, or canceled past its month", () => {
    expect(needsPayment(branch({ billingStatus: "PENDING_PAYMENT" }), now)).toBe(true);
    expect(needsPayment(branch({ billingStatus: "PAST_DUE" }), now)).toBe(true);
    expect(needsPayment(branch({ billingStatus: "CANCELED", paidUntil: new Date(now.getTime() - 1) }), now)).toBe(true);
    expect(needsPayment(branch({ billingStatus: "CANCELED" }), now)).toBe(false);
    expect(needsPayment(branch({ billingStatus: "FREE" }), now)).toBe(false);
    expect(needsPayment(branch(), now)).toBe(false);
  });
});

describe("renewals", () => {
  it("only active monthly branches past their end are due", () => {
    expect(dueForRenewal({ ...branch({ paidUntil: new Date(now.getTime() - 1) }), isActive: true }, now)).toBe(true);
    expect(dueForRenewal({ ...branch(), isActive: true }, now)).toBe(false);
    expect(dueForRenewal({ ...branch({ billingInterval: "ONE_TIME", paidUntil: new Date(0) }), isActive: true }, now)).toBe(false);
    expect(dueForRenewal({ ...branch({ billingStatus: "CANCELED", paidUntil: new Date(0) }), isActive: false }, now)).toBe(false);
  });

  it("a running branch's next month continues from its end; a stopped one starts today", () => {
    const end = new Date(now.getTime() - DAY);
    expect(nextPeriodStart(branch({ paidUntil: end }), now)).toEqual(end);
    expect(nextPeriodStart(branch({ billingStatus: "PAST_DUE", paidUntil: end }), now)).toEqual(now);
    expect(nextPeriodStart(branch({ paidUntil: new Date(now.getTime() - 40 * DAY) }), now)).toEqual(now);
  });

  it("a stopped branch is retried for 7 days", () => {
    expect(stillRetried({ billingStatus: "PAST_DUE", renewalFailedAt: new Date(now.getTime() - 6 * DAY) }, now)).toBe(true);
    expect(stillRetried({ billingStatus: "PAST_DUE", renewalFailedAt: new Date(now.getTime() - 8 * DAY) }, now)).toBe(false);
    expect(stillRetried({ billingStatus: "ACTIVE", renewalFailedAt: now }, now)).toBe(false);
  });

  it("what the owner sees", () => {
    expect(billingState(branch({ billingStatus: "FREE" }), now)).toBeNull();
    expect(billingState(branch(), now)).toBe("active");
    expect(billingState(branch({ billingInterval: "ONE_TIME" }), now)).toBe("paid_once");
    expect(billingState(branch({ billingStatus: "CANCELED", paidUntil: new Date(0) }), now)).toBe("ended");
  });
});
