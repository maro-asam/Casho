"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Code2, Globe2, Languages, Repeat2, Search, ShoppingBag, Smartphone, X } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { THEME_CATALOG, THEME_FIELDS, catalogTheme, matchesQuery, newestThemes, usedFields, type CatalogTheme, type ThemeFieldId } from "@/lib/themes-catalog/catalog";
import ThemeArt from "./ThemeArt";
import ThemeCard from "./ThemeCard";
import { fill, useThemesCopy } from "./copy";

const WHY_ICONS = [Code2, Repeat2, Smartphone, Globe2, Languages, ShoppingBag];

/** casho.store/themes: hero, trending, new, every theme by field, why, FAQ. */
export default function ThemesLanding({ trending, liveDemos }: { trending: string[]; liveDemos: string[] }) {
  const live = new Set(liveDemos);
  const trendingThemes = trending.map((id) => catalogTheme(id)).filter((t): t is CatalogTheme => !!t);
  return (
    <>
      <ThemesHero />
      <Rail kind="trending" themes={trendingThemes} live={live} ranked />
      <Rail kind="fresh" themes={newestThemes()} live={live} surface />
      <Explorer live={live} />
      <Why />
      <Faq />
    </>
  );
}

function ThemesHero() {
  const c = useThemesCopy().hero;
  const { lang } = useLang();
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;
  const [left, center, right] = ["beit", "clothes", "qirat"].map((id) => catalogTheme(id)!);

  return (
    <section aria-labelledby="themes-hero-title" className="al-section th-hero overflow-hidden">
      <div className="al-container-wide text-center">
        <p className="al-eyebrow th-fade">{c.eyebrow}</p>
        <h1 id="themes-hero-title" className="al-hero-title mx-auto mt-4 text-balance">
          <span className="th-rise block">{c.title}</span>
          <span className="th-rise al-gradient-text block pb-[0.06em]" style={{ animationDelay: "90ms" }}>
            {c.accent}
          </span>
        </h1>
        <p className="al-subhead th-fade mx-auto mt-6 max-w-[680px] text-balance" style={{ animationDelay: "160ms" }}>
          {c.subtitle}
        </p>
        <div className="th-fade mt-8 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "220ms" }}>
          <Link href="/register" className="al-btn al-btn-filled">
            {c.primary}
          </Link>
          <a href="#all-themes" className="al-link">
            {c.secondary} <Chevron className="size-4" />
          </a>
        </div>
        <ul className="th-facts th-fade" style={{ animationDelay: "260ms" }}>
          {c.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>

      <div className="th-stage" aria-hidden={false}>
        <Link href={`/themes/${left.id}`} className="th-stage-side th-stage-start" tabIndex={-1}>
          <ThemeArt theme={left} alt={left.name[lang]} sizes="40vw" />
        </Link>
        <Link href={`/themes/${center.id}`} className="th-stage-main">
          <ThemeArt theme={center} alt={center.name[lang]} sizes="(min-width: 1024px) 60vw, 92vw" priority />
        </Link>
        <Link href={`/themes/${right.id}`} className="th-stage-phone" tabIndex={-1}>
          <ThemeArt theme={right} view="phone" alt={right.name[lang]} />
        </Link>
      </div>
    </section>
  );
}

function Rail({ kind, themes, live, ranked, surface }: { kind: "trending" | "fresh"; themes: CatalogTheme[]; live: Set<string>; ranked?: boolean; surface?: boolean }) {
  const c = useThemesCopy()[kind];
  if (themes.length === 0) return null;
  return (
    <section aria-labelledby={`themes-${kind}`} className={`al-section ${surface ? "al-section-surface" : ""}`}>
      <div className="al-container-wide">
        <p className="al-eyebrow">{c.eyebrow}</p>
        <h2 id={`themes-${kind}`} className="al-section-title mt-2 max-w-[820px] text-balance">
          {c.title}
        </h2>
        <div className={kind === "fresh" ? "th-grid th-grid-4 th-swipe mt-10" : "th-grid th-swipe mt-10"}>
          {themes.map((t, i) => (
            <ThemeCard key={t.id} theme={t} live={live.has(t.demo ?? "")} rank={ranked ? i + 1 : undefined} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Explorer({ live }: { live: Set<string> }) {
  const c = useThemesCopy().explorer;
  const { lang } = useLang();
  const [field, setField] = useState<ThemeFieldId | "all">("all");
  const [query, setQuery] = useState("");
  const fields = usedFields();

  const shown = useMemo(
    () => THEME_CATALOG.filter((t) => (field === "all" || t.fields.includes(field)) && matchesQuery(t, query)).reverse(),
    [field, query],
  );

  return (
    <section id="all-themes" aria-labelledby="themes-all" className="al-section scroll-mt-16">
      <div className="al-container-wide">
        <p className="al-eyebrow">{c.eyebrow}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-6">
          <h2 id="themes-all" className="al-section-title text-balance">
            {c.title}
          </h2>
          <label className="th-search">
            <Search className="size-4 shrink-0 opacity-60" aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={c.search} aria-label={c.search} />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label={c.clear}>
                <X className="size-4" />
              </button>
            )}
          </label>
        </div>

        <div className="th-chips" role="group" aria-label={c.eyebrow}>
          <button type="button" className="al-chip" aria-pressed={field === "all"} onClick={() => setField("all")}>
            {c.all}
          </button>
          {fields.map((f) => (
            <button key={f} type="button" className="al-chip" aria-pressed={field === f} onClick={() => setField(f)}>
              {THEME_FIELDS[f][lang]}
            </button>
          ))}
        </div>

        <p className="th-count" aria-live="polite">
          {fill(c.count, shown.length)}
        </p>

        {shown.length > 0 ? (
          <div className="th-grid mt-6">
            {shown.map((t) => (
              <ThemeCard key={t.id} theme={t} live={live.has(t.demo ?? "")} />
            ))}
          </div>
        ) : (
          <p className="th-empty">{c.empty}</p>
        )}
      </div>
    </section>
  );
}

function Why() {
  const c = useThemesCopy().why;
  return (
    <section aria-labelledby="themes-why" className="al-section al-section-surface">
      <div className="al-container-wide">
        <p className="al-eyebrow">{c.eyebrow}</p>
        <h2 id="themes-why" className="al-section-title mt-2 text-balance">
          {c.title}
        </h2>
        <div className="th-why mt-10">
          {c.items.map((item, i) => {
            const Icon = WHY_ICONS[i] ?? Code2;
            return (
              <div key={item.title} className="al-tile th-why-tile">
                <Icon className="size-7 text-(--al-tint)" strokeWidth={1.8} aria-hidden />
                <h3 className="th-why-title">{item.title}</h3>
                <p className="th-why-text">{item.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const c = useThemesCopy().faq;
  return (
    <section aria-labelledby="themes-faq" className="al-section">
      <div className="al-container">
        <p className="al-eyebrow">{c.eyebrow}</p>
        <h2 id="themes-faq" className="al-section-title mt-2">
          {c.title}
        </h2>
        <div className="th-faq mt-10">
          {c.items.map((item) => (
            <details key={item.q} className="th-faq-item">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
