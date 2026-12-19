import { describe, expect, it } from "vitest";

import { THEME_PRESET_IDS, getThemePreset, isPresetOpenTo, resolveStoreTheme, themesOpenTo } from "./store-themes";

describe("Casho Mawj preset", () => {
  it("is registered and made for the mawj store only", () => {
    expect(THEME_PRESET_IDS).toContain("mawj");
    expect(getThemePreset("mawj").onlyForStores).toEqual(["mawj"]);
  });

  it("is open to mawj, and to a store already on it, but to no one else", () => {
    expect(isPresetOpenTo("mawj", "mawj")).toBe(true);
    expect(isPresetOpenTo("mawj", "fiyonka")).toBe(false);
    expect(isPresetOpenTo("mawj", null)).toBe(false);
    expect(isPresetOpenTo("mawj", "renamed-store", "mawj")).toBe(true);
    expect(isPresetOpenTo("not-a-theme", "mawj")).toBe(false);
  });

  it("leaves every other theme open to every store", () => {
    for (const id of THEME_PRESET_IDS.filter((t) => t !== "mawj")) {
      expect(isPresetOpenTo(id, "fiyonka")).toBe(true);
      expect(isPresetOpenTo(id)).toBe(true);
    }
  });

  it("is listed only in mawj's pickers", () => {
    expect(themesOpenTo("mawj").map((t) => t.id)).toContain("mawj");
    expect(themesOpenTo("fiyonka").map((t) => t.id)).not.toContain("mawj");
    expect(themesOpenTo(null).map((t) => t.id)).not.toContain("mawj");
    expect(themesOpenTo("fiyonka")).toHaveLength(THEME_PRESET_IDS.length - 1);
  });

  it("defaults to the shore: banners whole, postcards, the gift card off until the merchant turns it on", () => {
    const { layout } = getThemePreset("mawj");
    expect(layout).toMatchObject({ heroStyle: "fullscreen", categoryCardStyle: "square", imageAspectRatio: "square", giftNote: false });
  });

  it("is adaptive: brand colors reach dark mode, surfaces don't", () => {
    const theme = resolveStoreTheme("mawj", { presetId: "mawj", tokenOverrides: { background: "#ffffff", primary: "#123456" } });
    expect(theme.tokens.background).toBe("#ffffff");
    expect(theme.darkTokens?.background).toBe(getThemePreset("mawj").darkTokens?.background);
    expect(theme.darkTokens?.primary).toBe("#123456");
  });
});
