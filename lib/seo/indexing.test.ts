import { describe, expect, it } from "vitest";
import { SubscriptionStatus } from "@prisma/client";
import { INDEXABLE_STORES, defaultStoreTitle, isSampleProduct, storeIndexBlock } from "./indexing";

describe("storeIndexBlock", () => {
  const open = { isIndexed: true, subscriptionStatus: SubscriptionStatus.ACTIVE, realProducts: 3 };

  it("lets an open store with real products be indexed", () => {
    expect(storeIndexBlock(open)).toBeNull();
    expect(storeIndexBlock({ ...open, isIndexed: null })).toBeNull();
    expect(storeIndexBlock({ ...open, subscriptionStatus: SubscriptionStatus.GRACE_PERIOD })).toBeNull();
  });

  it("keeps out a store the merchant turned off, first", () => {
    expect(storeIndexBlock({ ...open, isIndexed: false })).toBe("off");
    expect(storeIndexBlock({ isIndexed: false, subscriptionStatus: SubscriptionStatus.PAST_DUE, realProducts: 0 })).toBe("off");
  });

  it("keeps out a closed storefront", () => {
    for (const status of [SubscriptionStatus.PAST_DUE, SubscriptionStatus.CANCELED, SubscriptionStatus.INACTIVE]) {
      expect(storeIndexBlock({ ...open, subscriptionStatus: status })).toBe("closed");
    }
  });

  it("keeps out a store with only the sample catalog or nothing", () => {
    expect(storeIndexBlock({ ...open, realProducts: 0 })).toBe("no-products");
  });

  it("queries the same open statuses", () => {
    expect(INDEXABLE_STORES.subscriptionStatus).toEqual({ in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE_PERIOD] });
  });
});

describe("isSampleProduct", () => {
  it("spots the onboarding sample SKUs only", () => {
    expect(isSampleProduct("DEMO-fashion-1")).toBe(true);
    expect(isSampleProduct("SKU-1")).toBe(false);
    expect(isSampleProduct(null)).toBe(false);
  });
});

describe("defaultStoreTitle", () => {
  it("adds what the store sells to its name", () => {
    expect(defaultStoreTitle("Dona", ["Hoodies", "Jackets"], ", ")).toBe("Dona | Hoodies, Jackets");
    expect(defaultStoreTitle("موج", ["سلاسل", "أساور", "مجات"], "، ")).toBe("موج | سلاسل، أساور، مجات");
  });

  it("is the bare name with nothing to add", () => {
    expect(defaultStoreTitle("Dona", [], ", ")).toBe("Dona");
    expect(defaultStoreTitle("Dona", ["  ", "dona"], ", ")).toBe("Dona");
  });

  it("stays within the length Google shows, never cutting a name", () => {
    const title = defaultStoreTitle("Store", ["A".repeat(30), "B".repeat(30), "C"], ", ");
    expect(title).toBe(`Store | ${"A".repeat(30)}`);
    expect(defaultStoreTitle("Store", ["X".repeat(80)], ", ")).toBe("Store");
  });

  it("drops repeats and tidies spaces", () => {
    expect(defaultStoreTitle("S", ["Mugs", " Mugs ", "Gift  boxes"], ", ")).toBe("S | Mugs, Gift boxes");
  });
});
