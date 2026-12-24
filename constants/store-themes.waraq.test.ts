import { describe, expect, it } from "vitest";

import { THEME_CATEGORY_LIST, THEME_PRESET_IDS, getThemePreset, resolveStoreTheme } from "./store-themes";

describe("Casho Waraq preset", () => {
  it("is registered and adaptive: brand colors reach dark mode, surfaces don't", () => {
    expect(THEME_PRESET_IDS).toContain("waraq");
    const theme = resolveStoreTheme("waraq", { presetId: "waraq", tokenOverrides: { background: "#fffaf2", accent: "#0f766e", primary: "#2b1d5c" } });
    expect(theme.tokens.background).toBe("#fffaf2");
    expect(theme.darkTokens?.background).toBe(getThemePreset("waraq").darkTokens?.background);
    expect(theme.darkTokens?.accent).toBe("#0f766e");
    expect(theme.darkTokens?.primary).toBe("#2b1d5c");
  });

  it("defaults to the notebook, sticky notes and the book look", () => {
    const { layout } = getThemePreset("waraq");
    expect(layout).toMatchObject({ heroStyle: "fullscreen", categoryCardStyle: "square", productCardStyle: "default", books: true });
  });

  it("opens with the notebook, then the categories, and offers the ready list", () => {
    const { home } = getThemePreset("waraq").sections;
    expect(home.sectionOrder?.slice(0, 2)).toEqual(["showHero", "showCategories"]);
    expect(home.showSupplyList).toBe(true);
    expect(home.sectionOrder).toContain("showSupplyList");
  });

  it("keeps the ready list to this theme only", () => {
    for (const id of THEME_PRESET_IDS) if (id !== "waraq") expect(getThemePreset(id).sections.home.showSupplyList).toBe(false);
  });

  it("is listed for bookshops and stationery, and any store", () => {
    expect(THEME_CATEGORY_LIST.some((c) => c.id === "books")).toBe(true);
    expect(getThemePreset("waraq").categories).toEqual(expect.arrayContaining(["books", "general"]));
    expect(getThemePreset("waraq").onlyForStores).toBeUndefined();
  });
});
