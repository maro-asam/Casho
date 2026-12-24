import { describe, expect, it } from "vitest";
import { THEME_PRESET_IDS } from "@/types/store-theme.types";
import { getThemePreset } from "@/constants/store-themes";
import { hasThemeFeatures, switchValue, themeFeatureCount, themeSections, themeSwitches } from "./theme-features";

describe("Studio theme features", () => {
  it("lists every theme-only section under its theme", () => {
    expect(themeSections("waraq")).toEqual(["showSupplyList"]);
    expect(themeSections("bunn")).toEqual(expect.arrayContaining(["showBrewGuide", "showOrigins"]));
    expect(themeSections("default")).toEqual([]);
  });

  it("gives every theme with its own switch or section a features screen", () => {
    for (const id of THEME_PRESET_IDS) {
      if (themeSwitches(id).length || themeSections(id).length) expect(hasThemeFeatures(id)).toBe(true);
    }
    expect(themeFeatureCount("waraq")).toBe(2);
  });

  it("reads a switch the merchant never touched as the theme's default", () => {
    const [farha] = themeSwitches("farha");
    const [mawj] = themeSwitches("mawj");
    expect(switchValue(farha, getThemePreset("farha").layout)).toBe(true);
    expect(switchValue(mawj, getThemePreset("mawj").layout)).toBe(false);
    expect(switchValue(farha, { ...getThemePreset("farha").layout, giftNote: false })).toBe(false);
  });
});
