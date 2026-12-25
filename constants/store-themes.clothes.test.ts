import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Clothes preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("clothes");
    const theme = resolveStoreTheme("clothes", { presetId: "clothes", tokenOverrides: { background: "#fbfaf7", accent: "#0f766e", primary: "#1d3a8a" } });
    expect(theme.tokens.background).toBe("#fbfaf7");
    expect(theme.darkTokens?.background).toBe(getThemePreset("clothes").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#0f766e");
    expect(theme.darkTokens?.primary).toBe("#1d3a8a");
  });

  it("defaults to the slideshow, story circles and its own switches on", () => {
    const { layout } = getThemePreset("clothes");
    expect(layout).toMatchObject({ navbar: "default", heroStyle: "fullscreen", categoryCardStyle: "circle", productCardStyle: "default", stickyBuy: true, stockCount: true });
  });

  it("opens with the slideshow and the categories, and offers its own sections", () => {
    const { home } = getThemePreset("clothes").sections;
    expect(home.sectionOrder?.slice(0, 2)).toEqual(["showHero", "showCategories"]);
    for (const key of ["showCategoryTabs", "showShopTheLook", "showSizeFinder"] as const) {
      expect(home[key]).toBe(true);
      expect(home.sectionOrder).toContain(key);
    }
  });

  it("keeps the tabs and the look to this theme only", () => {
    for (const id of THEME_PRESET_IDS) {
      if (id === "clothes") continue;
      expect(getThemePreset(id).sections.home.showCategoryTabs).toBe(false);
      expect(getThemePreset(id).sections.home.showShopTheLook).toBe(false);
    }
  });

  it("is listed for fashion and open to every store", () => {
    expect(getThemePreset("clothes").categories).toEqual(expect.arrayContaining(["fashion", "general"]));
    expect(getThemePreset("clothes").onlyForStores).toBeUndefined();
  });
});
