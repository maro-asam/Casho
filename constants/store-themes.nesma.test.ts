import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Nesma preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("nesma");
    const theme = resolveStoreTheme("nesma", { presetId: "nesma", tokenOverrides: { background: "#fffaf2", accent: "#0f766e", primary: "#2b1d5c" } });
    expect(theme.tokens.background).toBe("#fffaf2");
    expect(theme.darkTokens?.background).toBe(getThemePreset("nesma").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#0f766e");
    expect(theme.darkTokens?.primary).toBe("#2b1d5c");
  });

  it("defaults to the poster: banners whole, categories whole, the add button on every card", () => {
    const { layout } = getThemePreset("nesma");
    expect(layout).toMatchObject({ heroStyle: "fullscreen", productCardStyle: "default", categoryCardStyle: "square", buttonStyle: "pill", imageAspectRatio: "square" });
  });

  it("has no theme-only sections, so every switch is a standard one", () => {
    const { home } = getThemePreset("nesma").sections;
    for (const key of ["showCalculator", "showShoppingList", "showSpotlight", "showGiftFinder", "showBrewGuide", "showOrigins", "showProcess", "showPackages", "showSizeFinder", "showOccasions", "showSupplyList", "showShopTheLook", "showCategoryTabs"] as const) {
      expect(home[key]).toBe(false);
      expect(home.sectionOrder).not.toContain(key);
    }
  });

  it("is listed for any field", () => {
    expect(getThemePreset("nesma").categories).toContain("general");
  });
});
