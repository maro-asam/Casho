import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Beit preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("beit");
    const theme = resolveStoreTheme("beit", { presetId: "beit", tokenOverrides: { background: "#fffaf2", accent: "#0f766e", primary: "#2b1d5c" } });
    expect(theme.tokens.background).toBe("#fffaf2");
    expect(theme.darkTokens?.background).toBe(getThemePreset("beit").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#0f766e");
    expect(theme.darkTokens?.primary).toBe("#2b1d5c");
  });

  it("defaults to the showroom: a full-screen room, rooms as tiles, landscape pieces", () => {
    const { layout } = getThemePreset("beit");
    expect(layout).toMatchObject({ heroStyle: "fullscreen", categoryCardStyle: "square", imageAspectRatio: "landscape" });
  });

  it("opens with the room and then shop-by-room", () => {
    const { sectionOrder } = getThemePreset("beit").sections.home;
    expect(sectionOrder?.slice(0, 2)).toEqual(["showHero", "showCategories"]);
  });

  it("is listed for home and furniture stores, and any store", () => {
    expect(getThemePreset("beit").categories).toEqual(expect.arrayContaining(["home", "general"]));
    expect(getThemePreset("beit").onlyForStores).toBeUndefined();
  });
});
