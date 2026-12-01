"use client";

// The shopper's light / dark switch, for every theme. The store's own
// next-themes provider (StoreAppearance) keeps the choice and applies it;
// themes only draw the button. `enabled` is false when the merchant turned the
// switch off in the Studio — the store then always shows its main mode, and
// themes render no switch at all.

import { useCallback, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";

import { useOptionalStoreTheme } from "../../_context/StoreThemeContext";

export type Appearance = "system" | "light" | "dark";

const noSubscribe = () => () => {};

export function useAppearance() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const layout = useOptionalStoreTheme()?.layout;
  // The stored choice is only known after hydration: draw the neutral icon until then.
  const ready = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const set = useCallback((next: Appearance) => setTheme(next), [setTheme]);

  return {
    enabled: layout?.modeToggle === true,
    appearance: (theme ?? layout?.colorMode ?? "system") as Appearance,
    dark: resolvedTheme === "dark",
    set,
    ready,
  };
}
