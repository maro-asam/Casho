import { describe, expect, it } from "vitest";

import { canEditReview, statusFor, validateCustomerReview } from "./rules";

const ok = { name: "أحمد محمد", rating: 5, content: "المنتج جميل جدًا ووصل بسرعة." };

describe("validateCustomerReview", () => {
  it("accepts a normal review and cleans it", () => {
    const result = validateCustomerReview({ ...ok, name: "  أحمد‏   محمد ", content: "سطر أول\r\n\r\n\r\n\r\nسطر   تاني  " });
    expect(result).toEqual({
      ok: true,
      data: { customerName: "أحمد محمد", rating: 5, content: "سطر أول\n\nسطر تاني", customerPhone: null },
    });
  });

  it("needs a whole rating from 1 to 5", () => {
    expect(validateCustomerReview({ ...ok, rating: 0 })).toMatchObject({ ok: false, field: "rating" });
    expect(validateCustomerReview({ ...ok, rating: 6 })).toMatchObject({ ok: false, field: "rating" });
    expect(validateCustomerReview({ ...ok, rating: Number.NaN })).toMatchObject({ ok: false, field: "rating" });
    expect(validateCustomerReview({ ...ok, rating: 4.4 })).toMatchObject({ ok: true, data: { rating: 4 } });
  });

  it("needs a name and a real review", () => {
    expect(validateCustomerReview({ ...ok, name: " ا " })).toMatchObject({ ok: false, field: "name" });
    expect(validateCustomerReview({ ...ok, name: "ا".repeat(61) })).toMatchObject({ ok: false, field: "name" });
    expect(validateCustomerReview({ ...ok, content: "حلو" })).toMatchObject({ ok: false, field: "content" });
    expect(validateCustomerReview({ ...ok, content: "ا".repeat(2001) })).toMatchObject({ ok: false, field: "content" });
  });

  it("refuses links (spam)", () => {
    expect(validateCustomerReview({ ...ok, content: "اطلب من هنا https://spam.example/x رخيص" })).toMatchObject({ ok: false, field: "content" });
    expect(validateCustomerReview({ ...ok, content: "زوروا www.spam.example النهارده" })).toMatchObject({ ok: false, field: "content" });
  });

  it("keeps an optional phone in canonical form", () => {
    expect(validateCustomerReview({ ...ok, phone: "+20 101 234 5678" })).toMatchObject({ ok: true, data: { customerPhone: "01012345678" } });
    expect(validateCustomerReview({ ...ok, phone: "٠١٠١٢٣٤٥٦٧٨" })).toMatchObject({ ok: true, data: { customerPhone: "01012345678" } });
    expect(validateCustomerReview({ ...ok, phone: "   " })).toMatchObject({ ok: true, data: { customerPhone: null } });
    expect(validateCustomerReview({ ...ok, phone: "12ab" })).toMatchObject({ ok: false, field: "phone" });
  });

  it("survives garbage input from a public action", () => {
    // @ts-expect-error — the action is public; anything can arrive
    expect(validateCustomerReview(null)).toMatchObject({ ok: false });
    // @ts-expect-error — numbers instead of strings
    expect(validateCustomerReview({ name: 7, rating: "5", content: 9 })).toMatchObject({ ok: false, field: "name" });
  });
});

describe("moderation rules", () => {
  it("maps decisions to statuses", () => {
    expect(statusFor("approve")).toBe("APPROVED");
    expect(statusFor("reject")).toBe("REJECTED");
  });

  it("never lets the merchant reword a shopper's review", () => {
    expect(canEditReview("MERCHANT")).toBe(true);
    expect(canEditReview("CUSTOMER")).toBe(false);
  });
});
