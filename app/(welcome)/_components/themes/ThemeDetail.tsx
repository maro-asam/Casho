"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpLeft, ArrowUpRight, Check, ChevronLeft, ChevronRight, Monitor, Smartphone } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { THEME_FIELDS, THEME_STYLES, catalogTheme, isNewTheme, relatedThemes } from "@/lib/themes-catalog/catalog";
import { isLive } from "@/lib/themes-catalog/filter";
import ThemeArt, { themeVars } from "./ThemeArt";
import ThemeCard from "./ThemeCard";
import { useThemesCopy } from "./copy";

/** casho.store/themes/<id>: the theme's screen beside a panel that stays in view with its facts and buttons. */
export default function ThemeDetail({ id, demoUrl, liveDemos }: { id: string; demoUrl: string | null; liveDemos: string[] }) {
  const theme = catalogTheme(id)!;
  const { lang } = useLang();
  const c = useThemesCopy();
  const d = c.detail;
  const [view, setView] = useState<"desktop" | "phone">("desktop");
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;
  const Out = lang === "ar" ? ArrowUpLeft : ArrowUpRight;
  const live = new Set(liveDemos);
  const name = theme.name[lang];
  const fields = theme.fields.filter((f) => f !== "general");

  const actions = (
    <>
      <Link href={`/register?theme=${theme.id}`} className="th-btn th-btn-main">
        {d.start}
      </Link>
      {demoUrl && (
        <a href={demoUrl} target="_blank" rel="noopener" className="th-btn th-btn-soft">
          {d.demo}
          <Out className="size-4" aria-hidden />
        </a>
      )}
    </>
  );

  return (
    <div className="th-detail" style={themeVars(theme)}>
      <div className="th-wrap">
        <nav aria-label={c.crumbs.themes} className="th-crumbs">
          <Link href="/themes">{c.crumbs.themes}</Link>
          <Chevron className="size-3.5" aria-hidden />
          <span aria-current="page">{name}</span>
        </nav>

        <div className="th-detail-cols">
          <aside className="th-panel">
            <h1>
              {name}
              {isNewTheme(theme.id) && <span className="th-new">{c.card.new}</span>}
            </h1>
            <p className="th-panel-tagline">{theme.tagline[lang]}</p>

            <div className="th-panel-cta">
              {actions}
              <p>{d.startNote}</p>
            </div>

            <dl className="th-facts">
              <div>
                <dt>{d.bestFor}</dt>
                <dd>{theme.bestFor[lang]}</dd>
              </div>
              {fields.length > 0 && (
                <div>
                  <dt>{d.fields}</dt>
                  <dd>
                    {fields.map((f, i) => (
                      <span key={f}>
                        <Link href={`/themes?field=${f}#all-themes`}>{THEME_FIELDS[f][lang]}</Link>
                        {i < fields.length - 1 && (lang === "ar" ? "، " : ", ")}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              <div>
                <dt>{d.style}</dt>
                <dd>
                  <Link href={`/themes?style=${theme.style}#all-themes`}>{THEME_STYLES[theme.style][lang]}</Link>
                </dd>
              </div>
              <div>
                <dt>{d.colors}</dt>
                <dd>
                  <span className="th-swatches" aria-hidden>
                    {[theme.colors.bg, theme.colors.accent, theme.colors.primary, theme.colors.fg].map((color, i) => (
                      <i key={i} style={{ background: color }} />
                    ))}
                  </span>
                  <small>{d.colorsNote}</small>
                </dd>
              </div>
            </dl>
          </aside>

          <div className="min-w-0">
            <figure className="th-viewer" data-view={view}>
              <div className="th-viewer-bar">
                {theme.shot && (
                  <div className="th-switch" role="group" aria-label={d.device}>
                    <button type="button" aria-pressed={view === "desktop"} onClick={() => setView("desktop")}>
                      <Monitor className="size-4" aria-hidden />
                      {d.desktop}
                    </button>
                    <button type="button" aria-pressed={view === "phone"} onClick={() => setView("phone")}>
                      <Smartphone className="size-4" aria-hidden />
                      {d.phone}
                    </button>
                  </div>
                )}
                <figcaption>{theme.shot ? d.demoNote : d.previewNote}</figcaption>
              </div>
              <div className="th-viewer-stage">
                <div className="th-viewer-screen">
                  <ThemeArt key={view} theme={theme} view={view} alt={`${name} (${view === "phone" ? d.phone : d.desktop})`} sizes={view === "phone" ? "340px" : "(min-width: 1024px) 860px, 94vw"} priority />
                </div>
              </div>
            </figure>

            <section aria-labelledby="theme-about" className="th-about">
              <h2 id="theme-about">{d.about}</h2>
              <p>{theme.about[lang]}</p>
            </section>

            <section aria-labelledby="theme-highlights" className="th-about">
              <h2 id="theme-highlights">{d.highlights}</h2>
              <ul>
                {theme.highlights[lang].map((h) => (
                  <li key={h}>
                    <Check className="size-5" strokeWidth={2.4} aria-hidden />
                    {h}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>

      <section aria-labelledby="theme-related" className="th-band th-band-gray">
        <div className="th-wrap">
          <div className="th-related-head">
            <h2 id="theme-related" className="th-h2">
              {d.related}
            </h2>
            <Link href="/themes#all-themes" className="al-link">
              {d.allThemes} <Chevron className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="th-grid th-grid-3">
            {relatedThemes(theme.id).map((t) => (
              <ThemeCard key={t.id} theme={t} live={isLive(t, live)} />
            ))}
          </div>
        </div>
      </section>

      <div className="th-buybar">{actions}</div>
    </div>
  );
}
