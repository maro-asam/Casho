import Image from "next/image";
import type { CSSProperties } from "react";
import { THEME_PREVIEWS } from "@/app/(merchant)/(builder)/builder/_components/theme-previews";
import type { StoreThemeId } from "@/constants/store-themes";
import type { CatalogTheme } from "@/lib/themes-catalog/catalog";

/** The theme's colors as CSS variables, for frames and swatches. */
export function themeVars(theme: CatalogTheme): CSSProperties {
  const c = theme.colors;
  return { "--th-bg": c.bg, "--th-fg": c.fg, "--th-primary": c.primary, "--th-accent": c.accent } as CSSProperties;
}

/**
 * A theme's picture: the real screenshot from its demo store when there is
 * one, else the theme's own drawn preview (the Studio's thumbnail) on its
 * colors. `frame` wraps it in a browser window or a phone.
 */
export default function ThemeArt({
  theme,
  view = "desktop",
  alt,
  priority = false,
  sizes = "(min-width: 1024px) 33vw, 90vw",
}: {
  theme: CatalogTheme;
  view?: "desktop" | "phone";
  alt: string;
  priority?: boolean;
  sizes?: string;
}) {
  const Preview = THEME_PREVIEWS[theme.id as StoreThemeId];

  if (view === "phone") {
    return (
      <div className="th-phone" style={themeVars(theme)}>
        <div className="th-phone-screen">
          {theme.shot ? (
            <Image src={`/themes/${theme.id}-mobile.webp`} alt={alt} fill sizes="280px" className="object-cover object-top" priority={priority} />
          ) : (
            <div className="th-drawn th-drawn-phone" role="img" aria-label={alt}>
              {Preview && <Preview />}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="th-browser" style={themeVars(theme)}>
      <div className="th-browser-bar" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <div className="th-browser-screen">
        {theme.shot ? (
          <Image src={`/themes/${theme.id}-desktop.webp`} alt={alt} fill sizes={sizes} className="object-cover object-top" priority={priority} />
        ) : (
          <div className="th-drawn" role="img" aria-label={alt}>
            {Preview && <Preview />}
          </div>
        )}
      </div>
    </div>
  );
}
