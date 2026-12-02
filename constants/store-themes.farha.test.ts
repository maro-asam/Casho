import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Farha preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("farha");
    const theme = resolveStoreTheme("farha", { presetId: "farha", tokenOverrides: { background: "#fff8f2", accent: "#0f766e", primary: "#1e3a5f" } });
    expect(theme.tokens.background).toBe("#fff8f2");
    expect(theme.darkTokens?.background).toBe(getThemePreset("farha").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#0f766e");
    expect(theme.darkTokens?.primary).toBe("#1e3a5f");
  });

  it("defaults to the wrapped gift box: split hero, tag cards, square boxes, pill buttons, the gift card on", () => {
    const { layout } = getThemePreset("farha");
    expect(layout).toMatchObject({ heroStyle: "split", productCardStyle: "default", categoryCardStyle: "square", buttonStyle: "pill", imageAspectRatio: "square" });
    expect(layout.giftNote).toBe(true);
  });

  it("turns on the upcoming occasions, in order, and no other theme does", () => {
    const { home } = getThemePreset("farha").sections;
    expect(home.showOccasions).toBe(true);
    expect(home.sectionOrder).toContain("showOccasions");
    for (const id of THEME_PRESET_IDS) if (id !== "farha") expect(getThemePreset(id).sections.home.showOccasions).toBe(false);
  });

  it("brings the gift finder, and is listed under gifts", () => {
    const preset = getThemePreset("farha");
    expect(preset.sections.home.showGiftFinder).toBe(true);
    expect(preset.sections.home.sectionOrder).toContain("showGiftFinder");
    expect(preset.categories).toContain("gifts");
  });
});
