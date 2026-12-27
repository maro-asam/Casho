"use client";

import Link from "next/link";
import { useLang } from "../../_i18n/LanguageContext";
import { isNewTheme, type CatalogTheme } from "@/lib/themes-catalog/catalog";
import ThemeArt, { themeVars } from "./ThemeArt";
import { useThemesCopy } from "./copy";

/** One theme in the gallery: its screens on its own color, then its name and who it's for. */
export default function ThemeCard({ theme, live, priority }: { theme: CatalogTheme; live: boolean; priority?: boolean }) {
  const { lang } = useLang();
  const c = useThemesCopy();

  return (
    <article className="th-card" style={themeVars(theme)}>
      <Link href={`/themes/${theme.id}`} className="th-card-link">
        <div className="th-card-art" data-drawn={theme.shot ? undefined : ""}>
          <div className="th-card-desktop">
            <ThemeArt theme={theme} alt="" priority={priority} sizes="(min-width: 1280px) 420px, (min-width: 640px) 45vw, 92vw" />
          </div>
          {theme.shot && (
            <div className="th-card-phone">
              <ThemeArt theme={theme} view="phone" alt="" sizes="110px" />
            </div>
          )}
        </div>
        <div className="th-card-body">
          <h3 className="al-item-title th-card-title">{theme.name[lang]}</h3>
          {isNewTheme(theme.id) && <span className="th-new">{c.card.new}</span>}
          {live && (
            <span className="th-live">
              <i aria-hidden />
              {c.card.live}
            </span>
          )}
          <p className="al-item-note th-card-for">{theme.bestFor[lang]}</p>
        </div>
      </Link>
    </article>
  );
}
