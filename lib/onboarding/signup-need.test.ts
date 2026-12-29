import { describe, expect, it } from "vitest";
import { registerSchema, completeGoogleSchema } from "@/validations/auth.schema";
import { importPlatformFor, isNeedAnswered, signupNeedParts } from "./signup-need";

const email = {
  storeName: "بيت الأزياء",
  name: "منى علي",
  country: "مصر",
  businessType: "ملابس وأزياء",
  email: "mona@example.com",
  phoneNumber: "01012345678",
  password: "secret123",
  confirmPassword: "secret123",
};
const google = { storeName: email.storeName, country: email.country, businessType: email.businessType, phoneNumber: email.phoneNumber };

describe.each([
  ["email", registerSchema, email],
  ["google", completeGoogleSchema, google],
] as const)("%s signup need", (_, schema, base) => {
  const parse = (extra: Record<string, unknown>) => schema.safeParse({ ...base, ...extra });

  it("is required and must be a known key", () => {
    for (const signupNeed of [undefined, "", "عندي محل", "NOPE"]) {
      const res = parse({ signupNeed });
      expect(res.success).toBe(false);
      expect(res.error?.issues.map((i) => i.path[0])).toContain("signupNeed");
    }
    expect(parse({ signupNeed: "STARTING", currentPlatform: "" }).data).toMatchObject({ signupNeed: "STARTING", currentPlatform: null });
  });

  it("asks for the platform only when moving", () => {
    for (const currentPlatform of [undefined, "", "MAGENTO"]) {
      expect(parse({ signupNeed: "MIGRATING", currentPlatform }).error?.issues[0].path).toEqual(["currentPlatform"]);
    }
    expect(parse({ signupNeed: "MIGRATING", currentPlatform: "SHOPIFY" }).data).toMatchObject({ currentPlatform: "SHOPIFY" });
    expect(parse({ signupNeed: "PHYSICAL_SHOP", currentPlatform: "SHOPIFY" }).data).toMatchObject({ currentPlatform: null });
  });
});

describe("reading the answer", () => {
  it("older accounts have none", () => {
    expect(signupNeedParts({ signupNeed: null, currentPlatform: null })).toEqual([]);
    expect(importPlatformFor({ signupNeed: null, currentPlatform: null })).toBeNull();
  });

  it("opens the importer only for platforms we import from", () => {
    expect(importPlatformFor({ signupNeed: "MIGRATING", currentPlatform: "SHOPIFY" })).toBe("shopify");
    expect(importPlatformFor({ signupNeed: "MIGRATING", currentPlatform: "WOOCOMMERCE" })).toBe("woocommerce");
    expect(importPlatformFor({ signupNeed: "MIGRATING", currentPlatform: "CUSTOM" })).toBeNull();
    expect(importPlatformFor({ signupNeed: "EXPLORING", currentPlatform: "SHOPIFY" })).toBeNull();
  });

  it("is answered once a move names its platform", () => {
    expect(isNeedAnswered("MIGRATING", null)).toBe(false);
    expect(isNeedAnswered("MIGRATING", "OTHER")).toBe(true);
    expect(isNeedAnswered("EXPLORING", null)).toBe(true);
    expect(isNeedAnswered(null, null)).toBe(false);
  });
});
