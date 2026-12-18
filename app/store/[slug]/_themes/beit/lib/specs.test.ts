import { describe, expect, it } from "vitest";

import { hasSpecCard, parseTriple, readFurnitureSpecs, withUnit } from "./specs";

const row = (key: string, value: string) => ({ key, value });

describe("Casho Beit spec card", () => {
  it("reads separate measurements, adding سم to bare numbers", () => {
    const s = readFurnitureSpecs([row("العرض", "220"), row("العمق", "92"), row("الارتفاع", "84 سم")], "سم");
    expect(s.dims).toEqual({ width: "220 سم", depth: "92 سم", height: "84 سم" });
    expect(s.rest).toEqual([]);
    expect(hasSpecCard(s)).toBe(true);
  });

  it("reads a combined dimensions row in W × D × H order, Arabic digits included", () => {
    expect(readFurnitureSpecs([row("الأبعاد", "220×92×84 سم")], "سم").dims).toEqual({ width: "220 سم", depth: "92 سم", height: "84 سم" });
    expect(readFurnitureSpecs([row("Dimensions", "180 x 90 cm")], "سم").dims).toEqual({ width: "180 cm", height: "90 cm" });
    expect(parseTriple("٢٢٠×٩٢×٨٤", "سم")).toEqual({ width: "220 سم", depth: "92 سم", height: "84 سم" });
  });

  it("leaves a size row that isn't a measurement in the details", () => {
    const s = readFurnitureSpecs([row("المقاس", "كبير")], "سم");
    expect(s.dims).toEqual({});
    expect(s.rest).toEqual([row("المقاس", "كبير")]);
  });

  it("takes material and warranty, keeps everything else in order", () => {
    const s = readFurnitureSpecs([row("الخامة", "خشب زان"), row("بلد المنشأ", "دمياط"), row("الضمان", "5 سنين"), row("اللون", "جوزي")], "سم");
    expect(s.material).toBe("خشب زان");
    expect(s.warranty).toBe("5 سنين");
    expect(s.rest.map((r) => r.key)).toEqual(["بلد المنشأ", "اللون"]);
    expect(hasSpecCard(s)).toBe(true);
  });

  it("shows no card for a product without furniture details", () => {
    const s = readFurnitureSpecs([row("الخامة", "قطن")], "سم");
    expect(hasSpecCard(s)).toBe(false);
    expect(withUnit("حسب الطلب", "سم")).toBe("حسب الطلب");
  });
});
