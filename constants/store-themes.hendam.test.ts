import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Hendam preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("hendam");
    const theme = resolveStoreTheme("hendam", { presetId: "hendam", tokenOverrides: { background: "#faf8f5", accent: "#c2185b", primary: "#3a2a1f" } });
    expect(theme.tokens.background).toBe("#faf8f5");
    expect(theme.darkTokens?.background).toBe(getThemePreset("hendam").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#c2185b");
    expect(theme.darkTokens?.primary).toBe("#3a2a1f");
  });

  it("defaults to the fashion layout: centered header, campaign hero, bare portrait cards, pill buttons", () => {
    const { layout } = getThemePreset("hendam");
    expect(layout).toMatchObject({ navbar: "centered", heroStyle: "fullscreen", productCardStyle: "minimal", categoryCardStyle: "square", buttonStyle: "pill", imageAspectRatio: "portrait" });
  });

  it("turns on the size finder, in order, and only Clothes shares it", () => {
    const { home } = getThemePreset("hendam").sections;
    expect(home.showSizeFinder).toBe(true);
    expect(home.sectionOrder).toContain("showSizeFinder");
    for (const id of THEME_PRESET_IDS) if (id !== "hendam" && id !== "clothes") expect(getThemePreset(id).sections.home.showSizeFinder).toBe(false);
  });

  it("is listed under fashion", () => {
    expect(getThemePreset("hendam").categories).toContain("fashion");
  });
});
