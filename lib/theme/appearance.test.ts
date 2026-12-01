import { describe, expect, it } from "vitest";

import { SHOPPER_APPEARANCE_KEY, storeAppearanceConfig } from "./appearance";

describe("storeAppearanceConfig", () => {
  it("forces the main mode when shoppers can't switch", () => {
    expect(storeAppearanceConfig({ colorMode: "dark", modeToggle: false })).toMatchObject({ defaultTheme: "dark", forcedTheme: "dark" });
    expect(storeAppearanceConfig({ colorMode: "light", modeToggle: false }).forcedTheme).toBe("light");
  });

  it("follows the device with the switch off, never an old stored choice", () => {
    const config = storeAppearanceConfig({ colorMode: "system", modeToggle: false });
    expect(config.forcedTheme).toBeUndefined();
    expect(config.defaultTheme).toBe("system");
    expect(config.storageKey).not.toBe(SHOPPER_APPEARANCE_KEY);
  });

  it("remembers the shopper's choice when the switch is on", () => {
    expect(storeAppearanceConfig({ colorMode: "dark", modeToggle: true })).toEqual({ storageKey: SHOPPER_APPEARANCE_KEY, defaultTheme: "dark" });
  });

  it("keeps the Studio preview off the dashboard's key, one key per main mode", () => {
    const light = storeAppearanceConfig({ colorMode: "light", modeToggle: true, studio: true }).storageKey;
    const dark = storeAppearanceConfig({ colorMode: "dark", modeToggle: true, studio: true }).storageKey;
    expect(light).not.toBe("theme");
    expect(light).not.toBe(dark);
  });
});
