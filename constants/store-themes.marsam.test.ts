import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Marsam preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("marsam");
    const theme = resolveStoreTheme("marsam", { presetId: "marsam", tokenOverrides: { background: "#f7f6f2", accent: "#ff4f1a", primary: "#0b3d2e" } });
    expect(theme.tokens.background).toBe("#f7f6f2");
    expect(theme.darkTokens?.background).toBe(getThemePreset("marsam").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#ff4f1a");
    expect(theme.darkTokens?.primary).toBe("#0b3d2e");
  });

  it("asks services for the brief by default, and the Studio switch turns it off", () => {
    expect(getThemePreset("marsam").layout.brief).toBe(true);
    expect(resolveStoreTheme("marsam", { presetId: "marsam", layoutOverrides: { brief: false } }).layout.brief).toBe(false);
  });

  it("turns on its own sections, in order, and no other theme does", () => {
    const { home } = getThemePreset("marsam").sections;
    for (const key of ["showProcess", "showPackages"] as const) {
      expect(home[key]).toBe(true);
      expect(home.sectionOrder).toContain(key);
      for (const id of THEME_PRESET_IDS) if (id !== "marsam") expect(getThemePreset(id).sections.home[key]).toBe(false);
    }
  });

  it("is listed under digital", () => {
    expect(getThemePreset("marsam").categories).toContain("digital");
  });
});
