import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Warsha preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("warsha");
    const theme = resolveStoreTheme("warsha", { presetId: "warsha", tokenOverrides: { background: "#fbfaf7", accent: "#e5352b", primary: "#12233f" } });
    expect(theme.tokens.background).toBe("#fbfaf7");
    expect(theme.darkTokens?.background).toBe(getThemePreset("warsha").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#e5352b");
  });

  it("opens with the search bar, the slideshow and the finder right under it", () => {
    const { layout, sections } = getThemePreset("warsha");
    expect(layout).toMatchObject({ navbar: "compact", heroStyle: "fullscreen", categoryCardStyle: "square", fitCheck: true, stickyBuy: true, stockCount: true });
    expect(sections.home.sectionOrder?.slice(0, 2)).toEqual(["showHero", "showFitFinder"]);
  });

  it("keeps the finder and the brands to this theme", () => {
    for (const id of THEME_PRESET_IDS) {
      const { home } = getThemePreset(id).sections;
      expect(home.showFitFinder).toBe(id === "warsha");
      expect(home.showBrands).toBe(id === "warsha");
    }
  });

  it("is open to every store", () => {
    expect(getThemePreset("warsha").categories).toContain("general");
    expect(getThemePreset("warsha").onlyForStores).toBeUndefined();
  });
});
