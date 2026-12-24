import { describe, expect, it } from "vitest";

import { bookFactKey, readBookFacts } from "./books";

describe("Casho Waraq — book facts from a product's details", () => {
  it("reads the common Arabic and English keys, whatever the spelling", () => {
    expect(bookFactKey("المؤلف")).toBe("author");
    expect(bookFactKey("الكاتب")).toBe("author");
    expect(bookFactKey("تأليف")).toBe("author");
    expect(bookFactKey("Author")).toBe("author");
    expect(bookFactKey("دار النشر")).toBe("publisher");
    expect(bookFactKey("الناشر")).toBe("publisher");
    expect(bookFactKey("عدد الصفحات")).toBe("pages");
    expect(bookFactKey("نوع الغلاف")).toBe("cover");
    expect(bookFactKey("الطبعة")).toBe("edition");
    expect(bookFactKey("سنة النشر")).toBe("year");
    expect(bookFactKey("ISBN")).toBe("isbn");
    expect(bookFactKey("ردمك")).toBe("isbn");
    expect(bookFactKey("السن المناسب")).toBe("age");
    expect(bookFactKey("الفئة العمرية")).toBe("age");
    expect(bookFactKey("المترجم")).toBe("translator");
  });

  it("leaves other details alone", () => {
    expect(bookFactKey("الخامة")).toBeNull();
    expect(bookFactKey("اللون")).toBeNull();
    expect(bookFactKey("عدد الأوراق")).toBeNull();
  });

  it("is a book only when an author, a publisher or an ISBN is given", () => {
    expect(readBookFacts([{ key: "المؤلف", value: "نجيب محفوظ" }]).isBook).toBe(true);
    expect(readBookFacts([{ key: "دار النشر", value: "دار الشروق" }]).isBook).toBe(true);
    expect(readBookFacts([{ key: "ISBN", value: "978-977-09-1234-5" }]).isBook).toBe(true);
    // A notebook: pages and a cover alone don't make a book.
    expect(readBookFacts([{ key: "عدد الصفحات", value: "100" }, { key: "الغلاف", value: "سلك" }]).isBook).toBe(false);
    expect(readBookFacts([]).isBook).toBe(false);
    expect(readBookFacts(null).isBook).toBe(false);
  });

  it("returns facts in reading order, the first row of each, and the keys it used", () => {
    const r = readBookFacts([
      { key: "عدد الصفحات", value: " 320 " },
      { key: "الخامة", value: "ورق" },
      { key: "المؤلف", value: "رضوى عاشور" },
      { key: "الكاتب", value: "مكرر" },
      { key: "دار النشر", value: "دار الشروق" },
      { key: "الطبعة", value: "" },
    ]);
    expect(r.author).toBe("رضوى عاشور");
    expect(r.facts).toEqual([
      { key: "author", value: "رضوى عاشور" },
      { key: "publisher", value: "دار الشروق" },
      { key: "pages", value: "320" },
    ]);
    expect(r.usedKeys.sort()).toEqual(["المؤلف", "دار النشر", "عدد الصفحات"].sort());
  });
});
