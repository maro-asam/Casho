"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";

import type { StoreAppearanceConfig } from "@/lib/theme/appearance";

/**
 * The store's light / dark, as the merchant set it in the Studio (main mode,
 * shopper switch). Its script puts the class on <html> before the first paint,
 * so a dark store never flashes white. The root layout's provider steps aside
 * on storefronts (SiteThemeProvider).
 */
export function StoreAppearance({ config, children }: { config: StoreAppearanceConfig; children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      enableSystem
      disableTransitionOnChange
      storageKey={config.storageKey}
      defaultTheme={config.defaultTheme}
      forcedTheme={config.forcedTheme}
    >
      {children}
    </ThemeProvider>
  );
}
