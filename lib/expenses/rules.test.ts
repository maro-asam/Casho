import { describe, expect, it } from "vitest";
import {
  addMonths,
  cairoPeriod,
  dayAllowed,
  duePeriods,
  expenseSchema,
  firstPeriodFor,
  netProfitOf,
  periodBounds,
  recurringDay,
  recurringSchema,
  totalsByCategory,
} from "./rules";

// 2026-12-28 12:00 Cairo (UTC+2).
const NOW = new Date("2026-12-28T10:00:00Z");

describe("months", () => {
  it("steps across years", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });

  it("uses Cairo's calendar: 23:30 UTC on the 31st is already the next month in Cairo", () => {
    expect(cairoPeriod(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01");
  });

  it("bounds a month at Cairo midnight", () => {
    const { from, to } = periodBounds("2026-12");
    expect(from.toISOString()).toBe("2026-11-30T22:00:00.000Z");
    expect(to.toISOString()).toBe("2026-12-31T22:00:00.000Z");
  });
});

describe("monthly expenses", () => {
  const base = { isActive: true, startPeriod: "2026-10", lastPeriod: null, dayOfMonth: 5 };

  it("catches up every month from the first one, this month once its day has come", () => {
    expect(duePeriods(base, NOW)).toEqual(["2026-10", "2026-11", "2026-12"]);
  });

  it("waits for this month's day", () => {
    expect(duePeriods({ ...base, dayOfMonth: 28 }, new Date("2026-12-27T10:00:00Z"))).toEqual(["2026-10", "2026-11"]);
  });

  it("never records a month again, even one deleted by hand", () => {
    expect(duePeriods({ ...base, lastPeriod: "2026-12" }, NOW)).toEqual([]);
    expect(duePeriods({ ...base, lastPeriod: "2026-11" }, NOW)).toEqual(["2026-12"]);
  });

  it("records nothing while stopped", () => {
    expect(duePeriods({ ...base, isActive: false }, NOW)).toEqual([]);
  });

  it("catches up at most a year", () => {
    expect(duePeriods({ ...base, startPeriod: "2020-01" }, NOW)).toHaveLength(12);
  });

  it("starts this month when its day hasn't passed, else next month", () => {
    expect(firstPeriodFor(28, NOW)).toBe("2026-12");
    expect(firstPeriodFor(1, NOW)).toBe("2027-01");
    expect(recurringDay("2027-01", 1)).toBe("2027-01-01");
  });
});

describe("input", () => {
  it("turns pounds into piasters", () => {
    const parsed = expenseSchema.parse({ category: "rent", amount: "1250.5", day: "2026-12-01" });
    expect(parsed.amount).toBe(125050);
    expect(parsed.branchId).toBeNull();
    expect(parsed.method).toBe("CASH");
  });

  it("asks what an «other» expense was", () => {
    const result = expenseSchema.safeParse({ category: "other", amount: "10", day: "2026-12-01" });
    expect(result.success).toBe(false);
  });

  it("refuses zero, negative and unknown kinds", () => {
    expect(expenseSchema.safeParse({ category: "rent", amount: "0", day: "2026-12-01" }).success).toBe(false);
    expect(expenseSchema.safeParse({ category: "rent", amount: "-5", day: "2026-12-01" }).success).toBe(false);
    expect(expenseSchema.safeParse({ category: "taxes!", amount: "5", day: "2026-12-01" }).success).toBe(false);
  });

  it("keeps a monthly day between 1 and 28", () => {
    expect(recurringSchema.safeParse({ category: "rent", amount: "5", dayOfMonth: "31" }).success).toBe(false);
    expect(recurringSchema.parse({ category: "rent", amount: "5", dayOfMonth: "28" }).dayOfMonth).toBe(28);
  });

  it("refuses days in the future (Cairo)", () => {
    expect(dayAllowed("2026-12-28", NOW)).toBe(true);
    expect(dayAllowed("2026-12-29", NOW)).toBe(false);
  });
});

describe("totals", () => {
  it("sums per category, biggest first, unknown kinds under «other»", () => {
    expect(
      totalsByCategory([
        { category: "rent", amount: 500 },
        { category: "marketing", amount: 900, count: 3 },
        { category: "rent", amount: 500 },
        { category: "legacy", amount: 1 },
      ]),
    ).toEqual([
      { category: "rent", amount: 1000, count: 2 },
      { category: "marketing", amount: 900, count: 3 },
      { category: "other", amount: 1, count: 1 },
    ]);
  });

  it("net profit is gross profit minus expenses", () => {
    expect(netProfitOf(10_000, 12_500)).toBe(-2_500);
  });
});
