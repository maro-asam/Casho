import { describe, expect, it } from "vitest";
import { normalizeSignupTheme } from "./theme-cookie";

describe("signup theme cookie", () => {
  it("keeps a plausible theme id, lowercased", () => {
    expect(normalizeSignupTheme("clothes")).toBe("clothes");
    expect(normalizeSignupTheme(" Waraq ")).toBe("waraq");
  });

  it("drops anything that isn't a short id", () => {
    for (const v of [null, undefined, "", "a", "../x", "clo thes", "x".repeat(30), "bunn1"]) expect(normalizeSignupTheme(v)).toBeNull();
  });
});
