"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { catalogTheme, type CatalogTheme } from "@/lib/themes-catalog/catalog";
import ThemeArt, { themeVars } from "./ThemeArt";
import { fill, useThemesCopy } from "./copy";

// The themes the visitor can put on the screen: all have real screenshots.
const SHOW = ["bunn", "hendam", "farha", "beit", "clothes", "waraq"].map((id) => catalogTheme(id)).filter((t): t is CatalogTheme => !!t?.shot);

/**
 * The gallery's opening: pick a theme and the whole band wears its colors,
 * the way the visitor's own store would.
 */
export default function ThemesHero() {
  const c = useThemesCopy().hero;
  const { lang } = useLang();
  const [active, setActive] = useState(0);
  const theme = SHOW[active];
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;

  return (
    <section aria-labelledby="themes-title" className="th-hero" style={themeVars(theme)}>
      <div className="th-wrap th-hero-grid">
        <div className="th-hero-text">
          <h1 id="themes-title">{c.title}</h1>
          <p>{c.subtitle}</p>
          <div className="th-hero-cta">
            <Link href="/register" className="th-btn th-btn-theme">
              {c.primary}
            </Link>
            <a href="#all-themes" className="th-btn th-btn-line">
              {c.secondary}
              <ChevronDown className="size-4" aria-hidden />
            </a>
          </div>

          <div className="th-picker" role="group" aria-label={c.pick}>
            {SHOW.map((t, i) => (
              <button key={t.id} type="button" aria-pressed={i === active} onClick={() => setActive(i)} style={themeVars(t)}>
                <span aria-hidden />
                {t.name[lang].replace(/^(كاشو|Casho) /, "")}
              </button>
            ))}
          </div>
        </div>

        <div className="th-hero-stage">
          <div className="th-hero-desktop">
            {SHOW.map((t, i) => (
              <div key={t.id} className="th-layer" data-on={i === active ? "" : undefined} aria-hidden={i !== active}>
                <ThemeArt theme={t} alt={t.name[lang]} priority={i === 0} sizes="(min-width: 1024px) 760px, 94vw" />
              </div>
            ))}
          </div>
          <div className="th-hero-phone">
            {SHOW.map((t, i) => (
              <div key={t.id} className="th-layer" data-on={i === active ? "" : undefined} aria-hidden>
                <ThemeArt theme={t} view="phone" alt="" priority={i === 0} sizes="190px" />
              </div>
            ))}
          </div>
          <Link href={`/themes/${theme.id}`} className="th-hero-open">
            {fill(c.open, theme.name[lang])}
            <Chevron className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
