import { describe, expect, it } from "vitest";
import { testimonialSchema } from "./validation";

const base = { name: "منى علي", storeName: "بيت الورد", quote: "من أول أسبوع الطلبات بقت تيجي منظمة." };

describe("testimonialSchema", () => {
  it("accepts a review with no link or photo", () => {
    const r = testimonialSchema.parse({ ...base, storeUrl: "", photoUrl: "" });
    expect(r).toMatchObject({ ...base, storeUrl: null, photoUrl: null, published: true });
  });

  it("refuses non-web links and an empty quote", () => {
    expect(testimonialSchema.safeParse({ ...base, storeUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(testimonialSchema.safeParse({ ...base, photoUrl: "data:image/png;base64,xx" }).success).toBe(false);
    expect(testimonialSchema.safeParse({ ...base, quote: "  " }).success).toBe(false);
  });

  it("caps the quote at 280 characters", () => {
    expect(testimonialSchema.safeParse({ ...base, quote: "ا".repeat(281) }).success).toBe(false);
    expect(testimonialSchema.safeParse({ ...base, quote: "ا".repeat(280) }).success).toBe(true);
  });
});
