import { describe, expect, it } from "vitest";
import { cleanTransferLines } from "./transfer-workflow";

describe("transfer lines", () => {
  it("merges the same product/variant and keeps whole positive quantities", () => {
    expect(
      cleanTransferLines([
        { productId: "p1", requestedQuantity: 2 },
        { productId: "p1", variantId: "", requestedQuantity: 3 },
        { productId: "p1", variantId: "v1", requestedQuantity: 1 },
      ]),
    ).toEqual([
      { productId: "p1", variantId: null, requestedQuantity: 5 },
      { productId: "p1", variantId: "v1", requestedQuantity: 1 },
    ]);
  });

  it("refuses empty, fractional, zero, negative and forged lines", () => {
    expect(cleanTransferLines([])).toHaveProperty("error");
    expect(cleanTransferLines([{ productId: "p1", requestedQuantity: 1.5 }])).toHaveProperty("error");
    expect(cleanTransferLines([{ productId: "p1", requestedQuantity: 0 }])).toHaveProperty("error");
    expect(cleanTransferLines([{ productId: "p1", requestedQuantity: -3 }])).toHaveProperty("error");
    expect(cleanTransferLines([{ productId: "", requestedQuantity: 1 }])).toHaveProperty("error");
    expect(cleanTransferLines([{ productId: 5 as never, requestedQuantity: 1 }])).toHaveProperty("error");
    expect(cleanTransferLines("x" as never)).toHaveProperty("error");
  });
});
