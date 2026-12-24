import { describe, expect, it } from "vitest";
import { ARABIC_FONTS } from "@/constants/arabic-fonts";
import { THEME_PRESET_IDS } from "@/types/store-theme.types";
import { findThemeStyle, themeStyles } from "./theme-styles";

describe("ready-made theme styles", () => {
  it("gives every theme four valid styles with an Arabic font", () => {
    for (const id of THEME_PRESET_IDS) {
      const styles = themeStyles(id);
      expect(styles, id).toHaveLength(4);
      expect(new Set(styles.map((s) => s.name)).size, id).toBe(4);
      for (const s of styles) {
        for (const c of [s.primary, s.secondary, s.accent]) expect(c, `${s.id} ${c}`).toMatch(/^#[0-9a-f]{6}$/i);
        expect(s.font in ARABIC_FONTS, s.id).toBe(true);
      }
    }
  });

  it("finds a style only in its own theme", () => {
    expect(findThemeStyle("waraq", "waraq:forest")?.primary).toBe("#1f5b3e");
    expect(findThemeStyle("beit", "waraq:forest")).toBeNull();
  });
});
