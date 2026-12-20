import { describe, expect, it } from "vitest";
import { latinDigits, scanCandidates, undoArabicLayout, usKeyChar } from "./barcode";
import { paidShare, refundFor, refundLines, returnRefusal, returnableQuantity } from "./refund";

describe("scanner input", () => {
  it("reads the physical key whatever the keyboard layout", () => {
    expect(usKeyChar("KeyC", false)).toBe("c");
    expect(usKeyChar("KeyC", true)).toBe("C");
    expect(usKeyChar("Digit7", false)).toBe("7");
    expect(usKeyChar("Numpad7", false)).toBe("7");
    expect(usKeyChar("Minus", false)).toBe("-");
    expect(usKeyChar("ShiftLeft", true)).toBeNull();
    expect(usKeyChar("Enter", false)).toBeNull();
  });

  it("undoes codes typed on an Arabic keyboard", () => {
    expect(undoArabicLayout("ؤخحغ")).toBe("copy");
    expect(undoArabicLayout("لاش-12")).toBe("ba-12");
    expect(undoArabicLayout("6223000000001")).toBeNull();
  });

  it("turns Arabic-Indic digits into 0-9", () => {
    expect(latinDigits("٦٢٢٣٠٠٠")).toBe("6223000");
    expect(latinDigits("۱۲۳")).toBe("123");
  });

  it("offers every reading of a scan, most literal first", () => {
    expect(scanCandidates("  6223000000001\n")).toEqual(["6223000000001"]);
    expect(scanCandidates("٦٢٢٣ ٠٠١")).toEqual(["٦٢٢٣ ٠٠١", "6223001"]);
    expect(scanCandidates("ؤخحغ")).toEqual(["ؤخحغ", "copy"]);
    expect(scanCandidates("   ")).toEqual([]);
  });
});

describe("refunds", () => {
  const order = {
    total: 16000, // 200 of goods, 20% off the invoice
    shipping: 0,
    items: [
      { productId: "a", price: 5000, quantity: 2, discountAmount: 0 },
      { productId: "b", price: 10000, quantity: 1, discountAmount: 0 },
    ],
  };

  it("gives back the invoice discount's share, not the sticker price", () => {
    expect(paidShare(order)).toBe(0.8);
    const lines = refundLines(order, []);
    expect(refundFor(lines.get("a")!, 1)).toBe(4000);
    expect(refundFor(lines.get("b")!, 1)).toBe(8000);
  });

  it("never refunds shipping and never more than the items cost", () => {
    const online = { total: 11000, shipping: 1000, items: [{ productId: "a", price: 10000, quantity: 1, discountAmount: 0 }] };
    expect(refundFor(refundLines(online, []).get("a")!, 1)).toBe(10000);
    const odd = { total: 50000, shipping: 0, items: [{ productId: "a", price: 10000, quantity: 1, discountAmount: 0 }] };
    expect(paidShare(odd)).toBe(1);
  });

  it("adds up to exactly what was paid when a line comes back in several goes", () => {
    // 3 pieces for 100 EGP after a line discount: 33.33 + 33.33 + 33.34.
    const o = { total: 10000, shipping: 0, items: [{ productId: "a", price: 4000, quantity: 3, discountAmount: 2000 }] };
    let returned: { productId: string; quantity: number }[] = [];
    let refunded = 0;
    for (let i = 0; i < 3; i++) {
      const line = refundLines(o, returned).get("a")!;
      refunded += refundFor(line, 1);
      returned = [...returned, { productId: "a", quantity: 1 }];
    }
    expect(refunded).toBe(10000);
    expect(returnableQuantity(refundLines(o, returned).get("a")!)).toBe(0);
  });

  it("only takes back what the customer has", () => {
    expect(returnRefusal({ source: "POS", status: "PAID" })).toBeNull();
    expect(returnRefusal({ source: "POS", status: "CANCELED" })).not.toBeNull();
    expect(returnRefusal({ source: "STOREFRONT", status: "PENDING" })).not.toBeNull();
    expect(returnRefusal({ source: "STOREFRONT", status: "DELIVERED" })).toBeNull();
  });
});
