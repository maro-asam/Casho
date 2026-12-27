"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { THEME_PREVIEWS } from "@/app/(merchant)/(builder)/builder/_components/theme-previews";
import type { StoreThemeId } from "@/constants/store-themes";
import type { CatalogTheme } from "@/lib/themes-catalog/catalog";

/** The theme's colors as CSS variables, for its frames and panels. */
export function themeVars(theme: CatalogTheme): CSSProperties {
  const c = theme.colors;
  return { "--th-bg": c.bg, "--th-fg": c.fg, "--th-primary": c.primary, "--th-accent": c.accent } as CSSProperties;
}

/**
 * A theme's screen, filling its frame: the real screenshot from its demo store
 * when there is one, else the Studio's drawn preview scaled up to the frame.
 */
export default function ThemeArt({ theme, view = "desktop", alt, priority = false, sizes }: { theme: CatalogTheme; view?: "desktop" | "phone"; alt: string; priority?: boolean; sizes: string }) {
  if (!theme.shot) return <Drawn theme={theme} alt={alt} />;
  return <Image src={`/themes/${theme.id}-${view === "phone" ? "mobile" : "desktop"}.webp`} alt={alt} fill sizes={sizes} className="object-cover object-top" priority={priority} />;
}

/** The previews have fixed heights, so they're laid out this wide and scaled as one picture. */
const DRAWN_WIDTH = 250;

function Drawn({ theme, alt }: { theme: CatalogTheme; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const Preview = THEME_PREVIEWS[theme.id as StoreThemeId];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / DRAWN_WIDTH));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="th-drawn" dir="rtl" role="img" aria-label={alt}>
      <div style={{ width: DRAWN_WIDTH, transform: `scale(${scale})`, opacity: scale ? 1 : 0 }}>{Preview && <Preview />}</div>
    </div>
  );
}
