import { describe, expect, it } from "vitest";

import { daysOf, fieldOf, firstNumber, formatsOf, readService, splitList } from "./service";

const attrs = (o: Record<string, string>) => Object.entries(o).map(([key, value]) => ({ key, value }));

describe("Marsam service profile", () => {
  it("names fields from Arabic and English keys, any spelling", () => {
    expect(fieldOf("مدة التسليم")).toBe("delivery");
    expect(fieldOf("مده التسليم")).toBe("delivery");
    expect(fieldOf("Delivery time")).toBe("delivery");
    expect(fieldOf("عدد التعديلات")).toBe("revisions");
    expect(fieldOf("Revisions")).toBe("revisions");
    expect(fieldOf("عدد المقترحات")).toBe("concepts");
    expect(fieldOf("الملفات")).toBe("formats");
    expect(fieldOf("File types")).toBe("formats");
    expect(fieldOf("الباقة تشمل")).toBe("includes");
    expect(fieldOf("البرامج")).toBe("tools");
    expect(fieldOf("الترخيص")).toBe("license");
    expect(fieldOf("المقاس")).toBeNull();
    expect(fieldOf("اللون")).toBeNull();
  });

  it("reads numbers in Arabic-Indic digits and ranges", () => {
    expect(firstNumber("٣ أيام")).toBe(3);
    expect(firstNumber("2-3 days")).toBe(3);
    expect(firstNumber("من ٥ إلى ٧ أيام")).toBe(7);
    expect(firstNumber("بدون")).toBeNull();
  });

  it("turns delivery into days", () => {
    expect(daysOf("٣ أيام")).toBe(3);
    expect(daysOf("48 ساعة")).toBe(2);
    expect(daysOf("أسبوعين")).toBe(14);
    expect(daysOf("2 weeks")).toBe(14);
    expect(daysOf("يومين")).toBe(2);
    expect(daysOf("نفس اليوم")).toBeNull();
  });

  it("splits lists without breaking words that start with و", () => {
    expect(splitList("شعار، كارت شخصي و ورق مراسلات")).toEqual(["شعار", "كارت شخصي", "ورق مراسلات"]);
    expect(splitList("ألوان واضحة")).toEqual(["ألوان واضحة"]);
    expect(splitList("Logo, cards + guide")).toEqual(["Logo", "cards", "guide"]);
  });

  it("reads file formats as extensions and keeps words", () => {
    expect(formatsOf("AI, PDF و PNG")).toEqual(["AI", "PDF", "PNG"]);
    expect(formatsOf(".svg / .eps")).toEqual(["SVG", "EPS"]);
    expect(formatsOf("ملف كانفا")).toEqual(["ملف كانفا"]);
  });

  it("builds the profile and keeps the rest in order", () => {
    const p = readService(attrs({ "مدة التسليم": "٣ أيام", "التعديلات": "غير محدودة", "المقترحات": "٢", "الملفات": "AI, PNG", "يشمل": "شعار، ألوان", "المقاس": "1080×1080", "اللغة": "عربي" }));
    expect(p.isService).toBe(true);
    expect(p.delivery).toEqual({ label: "٣ أيام", count: 3 });
    expect(p.revisions).toEqual({ label: "غير محدودة", count: null, unlimited: true });
    expect(p.concepts?.count).toBe(2);
    expect(p.formats).toEqual(["AI", "PNG"]);
    expect(p.includes).toEqual(["شعار", "ألوان"]);
    expect(p.rest.map((a) => a.key)).toEqual(["المقاس", "اللغة"]);
  });

  it("is just a product without service facts", () => {
    const p = readService(attrs({ "الخامة": "قطن", "الملفات": "PDF" }));
    expect(p.isService).toBe(false);
    expect(p.formats).toEqual(["PDF"]);
  });
});
