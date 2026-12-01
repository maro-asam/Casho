// How a storefront picks light or dark (pure — StoreAppearance feeds it to
// next-themes, which applies it before the first paint).

import type { ColorMode } from "@/types/store-theme.types";

/** A shopper's own choice, kept per store (each store is its own origin). */
export const SHOPPER_APPEARANCE_KEY = "casho-appearance";
/** Never written: with the switch off a store follows its setting, never an old choice. */
const LOCKED_KEY = "casho-appearance-locked";

export type StoreAppearanceConfig = {
  storageKey: string;
  defaultTheme: ColorMode;
  /** Set when shoppers can't switch (next-themes can't force "system", so that one relies on the locked key). */
  forcedTheme?: "light" | "dark";
};

/**
 * `studio`: the owner's preview, which shares an origin with the dashboard.
 * It gets its own key (never the dashboard's `theme`), one per main mode, so
 * changing the main mode shows it even after peeking at the other one.
 */
export function storeAppearanceConfig({
  colorMode,
  modeToggle,
  studio = false,
}: {
  colorMode: ColorMode;
  modeToggle: boolean;
  studio?: boolean;
}): StoreAppearanceConfig {
  if (!modeToggle) {
    return { storageKey: LOCKED_KEY, defaultTheme: colorMode, forcedTheme: colorMode === "system" ? undefined : colorMode };
  }
  return { storageKey: studio ? `casho-studio-appearance:${colorMode}` : SHOPPER_APPEARANCE_KEY, defaultTheme: colorMode };
}
