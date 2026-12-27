import Image from "next/image";
import type { CSSProperties } from "react";
import type { CatalogTheme } from "@/lib/themes-catalog/catalog";

/** The theme's colors as CSS variables, for its frames and panels. */
export function themeVars(theme: CatalogTheme): CSSProperties {
  const c = theme.colors;
  return { "--th-bg": c.bg, "--th-fg": c.fg, "--th-primary": c.primary, "--th-accent": c.accent } as CSSProperties;
}

/** A theme's screen, filling its frame: the real screenshot from its demo store. */
export default function ThemeArt({ theme, view = "desktop", alt, priority = false, sizes }: { theme: CatalogTheme; view?: "desktop" | "phone"; alt: string; priority?: boolean; sizes: string }) {
  return <Image src={`/themes/${theme.id}-${view === "phone" ? "mobile" : "desktop"}.webp`} alt={alt} fill sizes={sizes} className="object-cover object-top" priority={priority} />;
}
