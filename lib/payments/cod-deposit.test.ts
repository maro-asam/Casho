import { describe, expect, it } from "vitest";

import {
  NO_DEPOSIT,
  cashDueOnDelivery,
  depositAmountFor,
  depositMethodsAvailable,
  depositRequiredFor,
  depositState,
  readCodDepositConfig,
  type CodDepositConfig,
} from "./cod-deposit";

const cfg = (over: Partial<CodDepositConfig>): CodDepositConfig => ({ ...NO_DEPOSIT, ...over });
const EGP = 100;

describe("readCodDepositConfig", () => {
  it("is off when nothing is saved or the rule can't work", () => {
    expect(readCodDepositConfig(null).mode).toBe("OFF");
    expect(readCodDepositConfig({ codDepositMode: "FIXED", codDepositValue: 0 }).mode).toBe("OFF");
    expect(readCodDepositConfig({ codDepositMode: "PERCENT", codDepositValue: 150 }).mode).toBe("OFF");
    expect(readCodDepositConfig({ codDepositMode: "nonsense", codDepositValue: 10 }).mode).toBe("OFF");
  });

  it("keeps a working rule and swaps reversed bounds", () => {
    const c = readCodDepositConfig({
      codDepositMode: "PERCENT",
      codDepositValue: 20,
      codDepositMin: 300 * EGP,
      codDepositMax: 50 * EGP,
      codDepositAudience: "RISKY",
      codDepositMethods: ["instapay", "instapay", ""],
    });
    expect(c).toMatchObject({ mode: "PERCENT", value: 20, min: 50 * EGP, max: 300 * EGP, audience: "RISKY", methods: ["instapay"] });
  });
});

describe("depositAmountFor", () => {
  it("fixed amount, never more than the order", () => {
    const c = cfg({ mode: "FIXED", value: 100 * EGP });
    expect(depositAmountFor(c, { total: 500 * EGP, shipping: 50 * EGP })).toBe(100 * EGP);
    expect(depositAmountFor(c, { total: 60 * EGP, shipping: 0 })).toBe(60 * EGP);
  });

  it("percent rounds up to a whole pound and respects bounds", () => {
    const c = cfg({ mode: "PERCENT", value: 15 });
    expect(depositAmountFor(c, { total: 333 * EGP, shipping: 0 })).toBe(50 * EGP); // 49.95 → 50
    expect(depositAmountFor({ ...c, min: 80 * EGP }, { total: 333 * EGP, shipping: 0 })).toBe(80 * EGP);
    expect(depositAmountFor({ ...c, max: 30 * EGP }, { total: 333 * EGP, shipping: 0 })).toBe(30 * EGP);
  });

  it("shipping fee mode asks nothing on free shipping", () => {
    const c = cfg({ mode: "SHIPPING" });
    expect(depositAmountFor(c, { total: 400 * EGP, shipping: 65 * EGP })).toBe(65 * EGP);
    expect(depositAmountFor(c, { total: 400 * EGP, shipping: 0 })).toBe(0);
  });

  it("only from the minimum order up", () => {
    const c = cfg({ mode: "FIXED", value: 50 * EGP, minOrder: 1000 * EGP });
    expect(depositAmountFor(c, { total: 999 * EGP, shipping: 0 })).toBe(0);
    expect(depositAmountFor(c, { total: 1000 * EGP, shipping: 0 })).toBe(50 * EGP);
  });

  it("off asks nothing", () => {
    expect(depositAmountFor(NO_DEPOSIT, { total: 500 * EGP, shipping: 50 * EGP })).toBe(0);
  });
});

describe("audience", () => {
  const c = cfg({ mode: "FIXED", value: 100 * EGP });
  const order = { total: 500 * EGP, shipping: 0 };
  it("risky numbers only", () => {
    const risky = { ...c, audience: "RISKY" as const };
    expect(depositRequiredFor(risky, order, { riskLevel: "LOW", deliveredHere: 0 })).toBe(0);
    expect(depositRequiredFor(risky, order, { riskLevel: "MEDIUM", deliveredHere: 0 })).toBe(100 * EGP);
  });
  it("customers the store never delivered to", () => {
    const fresh = { ...c, audience: "NEW_CUSTOMERS" as const };
    expect(depositRequiredFor(fresh, order, { riskLevel: "LOW", deliveredHere: 2 })).toBe(0);
    expect(depositRequiredFor(fresh, order, { riskLevel: "LOW", deliveredHere: 0 })).toBe(100 * EGP);
  });
});

describe("depositMethodsAvailable", () => {
  it("transfers with details, then Paymob; the merchant's pick narrows it", () => {
    const avail = { transferMethods: ["instapay", "vodafone_cash", "cash_on_delivery"], paymobReady: true };
    expect(depositMethodsAvailable(NO_DEPOSIT, avail)).toEqual(["instapay", "vodafone_cash", "paymob"]);
    expect(depositMethodsAvailable(cfg({ methods: ["paymob"] }), avail)).toEqual(["paymob"]);
  });
  it("a pick that matches nothing falls back to everything", () => {
    expect(depositMethodsAvailable(cfg({ methods: ["paymob"] }), { transferMethods: ["instapay"], paymobReady: false })).toEqual(["instapay"]);
  });
});

describe("cash due and state", () => {
  it("subtracts only a paid deposit", () => {
    expect(cashDueOnDelivery({ total: 500 * EGP, depositAmount: 100 * EGP, depositPaidAt: null })).toBe(500 * EGP);
    expect(cashDueOnDelivery({ total: 500 * EGP, depositAmount: 100 * EGP, depositPaidAt: new Date() })).toBe(400 * EGP);
    expect(cashDueOnDelivery({ total: 500 * EGP })).toBe(500 * EGP);
  });
  it("states", () => {
    expect(depositState({})).toBe("none");
    expect(depositState({ depositAmount: 100, depositMethod: "paymob" })).toBe("awaiting");
    expect(depositState({ depositAmount: 100, depositMethod: "instapay" })).toBe("review");
    expect(depositState({ depositAmount: 100, depositMethod: "instapay", depositPaidAt: new Date() })).toBe("paid");
  });
});
