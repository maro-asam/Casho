"use client";

import Link from "next/link";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { isNewTheme, type CatalogTheme } from "@/lib/themes-catalog/catalog";
import ThemeArt, { themeVars } from "./ThemeArt";
import { useThemesCopy } from "./copy";

/** One theme in the gallery: its screens on its own color, its name and who it's for, then its example store while that is open. */
export default function ThemeCard({ theme, live, priority }: { theme: CatalogTheme; live: boolean; priority?: boolean }) {
  const { lang } = useLang();
  const c = useThemesCopy();
  const Out = lang === "ar" ? ArrowUpLeft : ArrowUpRight;

  return (
    <article className="th-card" style={themeVars(theme)}>
      <Link href={`/themes/${theme.id}`} className="th-card-link">
        <div className="th-card-art">
          <div className="th-card-desktop">
            <ThemeArt theme={theme} alt="" priority={priority} sizes="(min-width: 1280px) 420px, (min-width: 640px) 45vw, 92vw" />
          </div>
          <div className="th-card-phone">
            <ThemeArt theme={theme} view="phone" alt="" sizes="110px" />
          </div>
        </div>
        <div className="th-card-body">
          <h3 className="al-item-title th-card-title">{theme.name[lang]}</h3>
          {isNewTheme(theme.id) && <span className="th-new">{c.card.new}</span>}
          <p className="al-item-note th-card-for">{theme.bestFor[lang]}</p>
        </div>
      </Link>
      {live && (
        <a href={`https://${theme.demo}.casho.store`} target="_blank" rel="noopener" className="th-card-demo" aria-label={`${c.card.demo}: ${theme.name[lang]}`}>
          {c.card.demo}
          <span dir="ltr">{theme.demo}.casho.store</span>
          <Out className="size-4" aria-hidden />
        </a>
      )}
    </article>
  );
}
