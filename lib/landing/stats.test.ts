import { describe, expect, it } from "vitest";
import { landingStats, roundDownForDisplay } from "./stats";

describe("roundDownForDisplay", () => {
  it("keeps two leading digits, never rounding up", () => {
    expect(roundDownForDisplay(0)).toBe(0);
    expect(roundDownForDisplay(-5)).toBe(0);
    expect(roundDownForDisplay(87)).toBe(87);
    expect(roundDownForDisplay(115)).toBe(110);
    expect(roundDownForDisplay(199)).toBe(190);
    expect(roundDownForDisplay(1757)).toBe(1700);
    expect(roundDownForDisplay(38_940)).toBe(38_000);
    expect(roundDownForDisplay(1_299_999)).toBe(1_200_000);
  });
});

describe("landingStats", () => {
  it("shows only numbers past their threshold", () => {
    expect(landingStats({ stores: 115, products: 610, orders: 50, salesPiasters: 3_959_400 })).toEqual([
      { key: "stores", value: 110 },
      { key: "products", value: 610 },
    ]);
  });

  it("shows nothing for a young platform", () => {
    expect(landingStats({ stores: 40, products: 120, orders: 3, salesPiasters: 50_000 })).toEqual([]);
  });

  it("reports sales in pounds", () => {
    const stats = landingStats({ stores: 500, products: 9000, orders: 2400, salesPiasters: 123_456_789 });
    expect(stats.map((s) => s.key)).toEqual(["stores", "orders", "salesPiasters", "products"]);
    expect(stats.find((s) => s.key === "salesPiasters")?.value).toBe(1_200_000);
  });
});
