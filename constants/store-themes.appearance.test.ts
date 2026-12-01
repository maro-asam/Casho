import { describe, expect, it } from "vitest";

import { buildThemeCSSString } from "@/lib/theme/build-css-vars";
import { THEME_PRESET_IDS } from "@/types/store-theme.types";
import { getThemePreset, mergeTokenOverrides, presetTokensFor, resolveStoreTheme } from "./store-themes";

describe("store appearance (Studio → الألوان والمظهر)", () => {
  it("every theme has a light and a dark version", () => {
    for (const id of THEME_PRESET_IDS) {
      const preset = getThemePreset(id);
      expect(presetTokensFor(preset, "light"), id).not.toBeNull();
      expect(presetTokensFor(preset, "dark"), id).not.toBeNull();
    }
  });

  it("keeps each theme's own appearance and switch by default", () => {
    const look = (id: string) => {
      const { colorMode, modeToggle } = resolveStoreTheme(id, null).layout;
      return [colorMode, modeToggle];
    };
    expect(look("default")).toEqual(["light", true]);
    expect(look("riwaq")).toEqual(["light", true]);
    expect(look("dune")).toEqual(["light", false]);
    expect(look("market")).toEqual(["system", true]);
    expect(look("gym")).toEqual(["dark", false]);
    expect(look("arena")).toEqual(["dark", false]);
  });

  it("opens a light theme in dark when the merchant picks dark", () => {
    const theme = resolveStoreTheme("default", { presetId: "default", layoutOverrides: { colorMode: "dark" } });
    expect(theme.colorScheme).toBe("dark");
    expect(theme.tokens.background).toBe(getThemePreset("default").darkTokens?.background);
    expect(theme.lightTokens?.background).toBe("#ffffff");
    expect(theme.darkTokens).toBeUndefined();
  });

  it("gives the dark themes a light day", () => {
    const theme = resolveStoreTheme("gym", { presetId: "gym", layoutOverrides: { colorMode: "light", modeToggle: true } });
    expect(theme.colorScheme).toBe("light");
    expect(theme.tokens.background).toBe(getThemePreset("gym").lightTokens?.background);
    expect(theme.darkTokens?.background).toBe("#0b0b0d");
    expect(theme.layout.modeToggle).toBe(true);
  });

  it("ignores a broken setting", () => {
    const theme = resolveStoreTheme("default", {
      presetId: "default",
      layoutOverrides: { colorMode: "sepia" as never, modeToggle: "yes" as never },
    });
    expect(theme.layout.colorMode).toBe("light");
    expect(theme.layout.modeToggle).toBe(true);
  });

  it("follows the device with the merchant's colors on the theme's own appearance", () => {
    const theme = resolveStoreTheme("market", { presetId: "market", tokenOverrides: { background: "#fff8f0" } });
    expect(theme.colorScheme).toBe("light");
    expect(theme.tokens.background).toBe("#fff8f0");
    expect(theme.darkTokens?.background).toBe("#000000");
  });

  it("keeps page colors with the appearance they were picked in", () => {
    // Picked in light (the preset's own), then the store switched to dark first.
    const config = { presetId: "default" as const, tokenOverrides: { background: "#fff8f0", primary: "#db2777" }, layoutOverrides: { colorMode: "dark" as const } };
    const theme = resolveStoreTheme("default", config);
    expect(theme.tokens.background).toBe(getThemePreset("default").darkTokens?.background);
    expect(theme.tokens.primary).toBe("#db2777");
    expect(theme.lightTokens?.background).toBe("#fff8f0");
    expect(theme.lightTokens?.primary).toBe("#db2777");
  });

  it("starts the main appearance's page colors fresh when one is edited there", () => {
    const config = { presetId: "default" as const, tokenOverrides: { background: "#fff8f0", foreground: "#222222", primary: "#db2777" } };
    const next = mergeTokenOverrides(config, { background: "#101010" }, "dark");
    expect(next.surfaceScheme).toBe("dark");
    expect(next.tokenOverrides).toEqual({ primary: "#db2777", background: "#101010" });

    const theme = resolveStoreTheme("default", { ...next, layoutOverrides: { colorMode: "dark" } });
    expect(theme.tokens.background).toBe("#101010");
    expect(theme.lightTokens?.background).toBe("#ffffff");
  });

  it("leaves page colors alone for brand edits and same-appearance edits", () => {
    const config = { presetId: "default" as const, tokenOverrides: { background: "#fff8f0" } };
    expect(mergeTokenOverrides(config, { primary: "#db2777" }, "dark")).toEqual({
      presetId: "default",
      tokenOverrides: { background: "#fff8f0", primary: "#db2777" },
    });
    expect(mergeTokenOverrides(config, { foreground: "#111111" }, "light").tokenOverrides).toEqual({ background: "#fff8f0", foreground: "#111111" });
  });

  it("writes the other appearance under its class", () => {
    const dark = buildThemeCSSString(resolveStoreTheme("gym", null));
    expect(dark).toContain(".light .store-theme-root {");
    expect(dark).toContain("color-scheme: dark;");
    const light = buildThemeCSSString(resolveStoreTheme("default", null));
    expect(light).toContain(".dark .store-theme-root {");
  });
});
