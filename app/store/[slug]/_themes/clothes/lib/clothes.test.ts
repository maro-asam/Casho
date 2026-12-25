import { describe, expect, it } from "vitest";

import { categoryTabs, chartRows, estimateSize, footLength, isLetterSizes, isVariety, letterOf, sizeGuideKind, storeLabelFor, storeLetters, swatchFill, lookPieces } from "./clothes";

describe("letter sizes", () => {
  it("reads every common spelling of a letter size", () => {
    expect(letterOf("m")).toBe("M");
    expect(letterOf(" XL ")).toBe("XL");
    expect(letterOf("2XL")).toBe("XXL");
    expect(letterOf("XXXL")).toBe("3XL");
    expect(letterOf("3xl")).toBe("3XL");
    expect(letterOf("٣XL")).toBe("3XL");
    expect(letterOf("x-l")).toBe("XL");
    expect(letterOf("لارج")).toBe("L");
    expect(letterOf("اكس لارج")).toBe("XL");
    expect(letterOf("ميديم")).toBe("M");
    expect(letterOf("42")).toBeNull();
    expect(letterOf("مقاس واحد")).toBeNull();
  });

  it("knows a letter scale from anything else", () => {
    expect(isLetterSizes(["S", "M", "L"])).toBe(true);
    expect(isLetterSizes(["S", "M", "Free"])).toBe(false);
    expect(isLetterSizes([])).toBe(false);
  });
});

describe("size guides", () => {
  it("gives letters the clothing chart", () => {
    expect(sizeGuideKind(["S", "M", "L"], ["قميص كتان"])).toBe("letters");
  });

  it("gives EU numbers the shoe chart only on shoes", () => {
    expect(sizeGuideKind(["40", "41", "42"], ["كوتشي جلد", "أحذية"])).toBe("shoes");
    expect(sizeGuideKind(["40", "41", "42"], ["بنطلون قماش"])).toBeNull();
    expect(sizeGuideKind(["30", "32"], ["Sneaker"])).toBeNull();
  });

  it("shows only the chart rows a piece comes in", () => {
    expect(chartRows("women", ["S", "M", "L"]).map((r) => r.size)).toEqual(["S", "M", "L"]);
    expect(chartRows("men", ["xl", "2XL"]).map((r) => r.size)).toEqual(["XL", "XXL"]);
  });

  it("turns an EU shoe size into a foot length", () => {
    expect(footLength(36)).toBe(22.5);
    expect(footLength(42)).toBe(26.5);
    expect(footLength(44)).toBe(28);
  });
});

describe("size finder", () => {
  it("estimates from weight, nudged by height", () => {
    expect(estimateSize(162, 58, "women")?.size).toBe("M");
    expect(estimateSize(175, 79, "men")?.size).toBe("L");
    // Same weight, much taller: one size up.
    expect(estimateSize(190, 79, "men")?.size).toBe("XL");
  });

  it("offers the next size up near the top of a size", () => {
    expect(estimateSize(162, 61, "women")).toEqual({ size: "M", roomy: "L" });
    expect(estimateSize(162, 57, "women")?.roomy).toBeNull();
  });

  it("stops at the ends of the scale and outside human ranges", () => {
    expect(estimateSize(150, 40, "women")?.size).toBe("XS");
    expect(estimateSize(180, 150, "men")?.size).toBe("4XL");
    expect(estimateSize(90, 60, "men")).toBeNull();
    expect(estimateSize(170, Number.NaN, "men")).toBeNull();
  });

  it("finds the store's own spelling of a size", () => {
    expect(storeLabelFor("XXL", ["m", "l", "2XL"])).toBe("2XL");
    expect(storeLabelFor("S", ["M", "L"])).toBeNull();
    expect(storeLetters([["L", "m"], ["XL", "M"], ["one size"]]).map((x) => x.label)).toEqual(["m", "L", "XL"]);
  });
});

describe("colors", () => {
  it("paints named colors and boxes prints", () => {
    expect(swatchFill("كحلي")).toBeTruthy();
    expect(isVariety(["كحلي", "بيج"])).toBe(false);
    expect(isVariety(["مشجر", "سادة"])).toBe(true);
  });
});

describe("home sections from the page's products", () => {
  const p = (id: string, categoryName: string | null, stock = 5, isFeatured = false) => ({ id, categoryName, stock, isFeatured });

  it("makes tabs from the biggest sections, in-stock first", () => {
    const tabs = categoryTabs([p("1", "تيشيرتات"), p("2", "تيشيرتات", 0), p("3", "تيشيرتات"), p("4", "جينز"), p("5", "جينز"), p("6", "جواكت"), p("1", "تيشيرتات")]);
    expect(tabs.map((t) => t.name)).toEqual(["تيشيرتات", "جينز"]);
    expect(tabs[0].products.map((x) => x.id)).toEqual(["1", "3", "2"]);
  });

  it("needs two sections with two pieces each", () => {
    expect(categoryTabs([p("1", "أ"), p("2", "أ"), p("3", "ب")])).toEqual([]);
    expect(categoryTabs([p("1", null), p("2", null)])).toEqual([]);
  });

  it("picks one in-stock piece per section for the look, featured first", () => {
    const look = lookPieces([p("1", "تيشيرتات"), p("2", "تيشيرتات", 5, true), p("3", "جينز", 0), p("4", "جينز"), p("5", "شوزات"), p("6", "شنط"), p("7", "إكسسوار")]);
    expect(look.map((x) => x.id)).toEqual(["2", "4", "5", "6"]);
  });
});
