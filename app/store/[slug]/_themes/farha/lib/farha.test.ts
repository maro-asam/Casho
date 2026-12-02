import { describe, expect, it } from "vitest";

import type { CategoryLink } from "../../types";
import { budgetTiers, inBudget, isVariety, niceRound, occasionCategory, upcomingOccasions } from "./farha";

const cat = (name: string, productCount = 3): CategoryLink => ({ id: name, name, slug: name, image: null, productCount });

describe("upcomingOccasions", () => {
  it("lists the coming occasions soonest first, with whole days left", () => {
    const list = upcomingOccasions({ year: 2027, month: 2, day: 1 }, 3);
    expect(list.map((o) => o.id)).toEqual(["ramadan", "valentine", "eidFitr"]);
    expect(list[1]).toMatchObject({ days: 13, approx: false });
    expect(list.every((o, i) => i === 0 || o.date >= list[i - 1].date)).toBe(true);
  });

  it("rolls a passed date over to next year, and counts today as zero", () => {
    const list = upcomingOccasions({ year: 2027, month: 3, day: 21 }, 8);
    expect(list.find((o) => o.id === "mothersDay")?.days).toBe(0);
    const valentine = list.find((o) => o.id === "valentine")!;
    expect(new Date(valentine.date).getUTCFullYear()).toBe(2028);
  });

  it("finds the Hijri occasions on the Umm al-Qura calendar, marked approximate", () => {
    const list = upcomingOccasions({ year: 2027, month: 1, day: 1 }, 8);
    const ramadan = list.find((o) => o.id === "ramadan");
    expect(ramadan?.approx).toBe(true);
    // 1 Ramadan 1448 falls on 8 Feb 2027 (Umm al-Qura).
    expect(new Date(ramadan!.date).toISOString().slice(0, 10)).toBe("2027-02-08");
    const fitr = list.find((o) => o.id === "eidFitr")!;
    expect(fitr.date).toBeGreaterThan(ramadan!.date);
  });
});

describe("occasionCategory", () => {
  it("matches a category by its name, only when it has products", () => {
    const cats = [cat("هدايا عيد الأم"), cat("فالنتاين", 0), cat("بوكسات")];
    expect(occasionCategory("mothersDay", cats)?.name).toBe("هدايا عيد الأم");
    expect(occasionCategory("valentine", cats)).toBeNull();
    expect(occasionCategory("ramadan", cats)).toBeNull();
  });
});

describe("budgets", () => {
  it("cuts the store's prices into round thirds", () => {
    expect(niceRound(430)).toBe(500);
    const tiers = budgetTiers([150, 250, 300, 450, 600, 900, 1200, 1800, 2500]);
    expect(tiers[0]).toEqual({ min: 0, max: tiers[1].min });
    expect(tiers.at(-1)?.max).toBe(0);
    expect(inBudget(3000, tiers.at(-1)!)).toBe(true);
  });

  it("gives none for a narrow catalog", () => {
    expect(budgetTiers([100, 110, 120])).toEqual([]);
    expect(budgetTiers([100, 900])).toEqual([]);
  });
});

describe("isVariety", () => {
  it("treats scents and flavors as boxes, colors as dots", () => {
    expect(isVariety(["فانيليا", "شوكولاتة"])).toBe(true);
    expect(isVariety(["أحمر", "أسود"])).toBe(false);
  });
});
