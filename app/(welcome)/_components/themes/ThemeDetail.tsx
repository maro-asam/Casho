"use client";

import Link from "next/link";
import { ArrowUpLeft, ArrowUpRight, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { THEME_FIELDS, catalogTheme, isNewTheme, relatedThemes } from "@/lib/themes-catalog/catalog";
import ThemeArt from "./ThemeArt";
import ThemeCard from "./ThemeCard";
import { fill, useThemesCopy } from "./copy";

/** casho.store/themes/<id>: the theme's own page. */
export default function ThemeDetail({ id, demoUrl, liveDemos }: { id: string; demoUrl: string | null; liveDemos: string[] }) {
  const theme = catalogTheme(id)!;
  const { lang } = useLang();
  const c = useThemesCopy();
  const d = c.detail;
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;
  const Out = lang === "ar" ? ArrowUpLeft : ArrowUpRight;
  const live = new Set(liveDemos);
  const name = theme.name[lang];
  const fields = theme.fields.filter((f) => f !== "general");

  return (
    <>
      <section aria-labelledby="theme-title" className="al-section th-detail-hero overflow-hidden">
        <div className="al-container-wide">
          <nav aria-label={c.crumbs.themes} className="th-crumbs">
            <Link href="/">{c.crumbs.home}</Link>
            <Chevron className="size-3.5" aria-hidden />
            <Link href="/themes">{c.crumbs.themes}</Link>
            <Chevron className="size-3.5" aria-hidden />
            <span aria-current="page">{name}</span>
          </nav>

          <div className="th-detail-head">
            <div>
              <p className="al-eyebrow flex items-center gap-2">
                {theme.bestFor[lang]}
                {isNewTheme(theme.id) && <span className="th-badge th-badge-new">{c.card.new}</span>}
              </p>
              <h1 id="theme-title" className="al-hero-title mt-3 text-balance">
                {name}
              </h1>
              <p className="th-detail-tagline">{theme.tagline[lang]}</p>
              <p className="al-subhead mt-5 max-w-[640px]">{theme.about[lang]}</p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href={`/register?theme=${theme.id}`} className="al-btn al-btn-filled">
                  {d.start}
                </Link>
                {demoUrl ? (
                  <a href={demoUrl} target="_blank" rel="noopener" className="al-btn al-btn-gray">
                    {d.demo} <Out className="size-4" />
                  </a>
                ) : (
                  <span className="th-soon">{d.noDemo}</span>
                )}
              </div>
            </div>

            <dl className="th-facts-card al-tile">
              {fields.length > 0 && (
                <div>
                  <dt>{d.fields}</dt>
                  <dd className="th-card-fields">
                    {fields.map((f) => (
                      <span key={f}>{THEME_FIELDS[f][lang]}</span>
                    ))}
                  </dd>
                </div>
              )}
              <div>
                <dt>{d.colors}</dt>
                <dd>
                  <div className="flex gap-2">
                    {[theme.colors.bg, theme.colors.fg, theme.colors.primary, theme.colors.accent].map((color, i) => (
                      <span key={i} className="th-swatch" style={{ background: color }} title={color} />
                    ))}
                  </div>
                  <p className="mt-2 text-[13px] text-(--al-muted)">{d.colorsNote}</p>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <figure className="th-showcase">
          <div className="th-showcase-desktop">
            <ThemeArt theme={theme} alt={`${name} — ${d.desktop}`} sizes="(min-width: 1024px) 70vw, 94vw" priority />
          </div>
          <div className={theme.shot ? "th-showcase-phone" : "th-showcase-phone th-drawn-only"}>
            <ThemeArt theme={theme} view="phone" alt={`${name} — ${d.phone}`} />
          </div>
          <figcaption className="th-showcase-note">{theme.shot ? d.demoNote : d.previewNote}</figcaption>
        </figure>
      </section>

      <section aria-labelledby="theme-highlights" className="al-section al-section-surface">
        <div className="al-container-wide">
          <p className="al-eyebrow">{d.highlightsEyebrow}</p>
          <h2 id="theme-highlights" className="al-section-title mt-2 max-w-[820px] text-balance">
            {fill(d.highlightsTitle, theme.bestFor[lang])}
          </h2>
          <ul className="th-highlights mt-10">
            {theme.highlights[lang].map((h) => (
              <li key={h} className="al-tile">
                <span className="th-check" style={{ background: theme.colors.primary, color: theme.colors.bg }}>
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                </span>
                {h}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="theme-related" className="al-section">
        <div className="al-container-wide">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="theme-related" className="al-section-title">
              {d.related}
            </h2>
            <Link href="/themes#all-themes" className="al-link">
              {d.allThemes} <Chevron className="size-4" />
            </Link>
          </div>
          <div className="th-grid th-swipe mt-10">
            {relatedThemes(theme.id).map((t) => (
              <ThemeCard key={t.id} theme={t} live={live.has(t.demo ?? "")} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
