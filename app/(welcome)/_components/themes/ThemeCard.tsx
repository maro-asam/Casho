"use client";

import Link from "next/link";
import { useLang } from "../../_i18n/LanguageContext";
import { THEME_FIELDS, isNewTheme, type CatalogTheme } from "@/lib/themes-catalog/catalog";
import ThemeArt from "./ThemeArt";
import { useThemesCopy } from "./copy";

/** One theme in a grid or rail: its picture, badges, name, tagline, fields. */
export default function ThemeCard({ theme, live, rank, priority }: { theme: CatalogTheme; live: boolean; rank?: number; priority?: boolean }) {
  const { lang } = useLang();
  const c = useThemesCopy();
  const fields = theme.fields.filter((f) => f !== "general").slice(0, 3);

  return (
    <article className="th-card group">
      <Link href={`/themes/${theme.id}`} className="th-card-link" aria-label={`${theme.name[lang]} — ${c.card.view}`}>
        <div className="th-card-art">
          <ThemeArt theme={theme} alt={theme.name[lang]} priority={priority} />
          <div className="th-badges">
            {rank !== undefined && <span className="th-badge th-badge-rank">#{rank}</span>}
            {isNewTheme(theme.id) && <span className="th-badge th-badge-new">{c.card.new}</span>}
            {live && <span className="th-badge th-badge-live"><i aria-hidden />{c.card.live}</span>}
          </div>
        </div>
        <div className="th-card-body">
          <div className="flex items-center gap-2">
            <span className="th-dot" style={{ background: theme.colors.primary }} aria-hidden />
            <span className="th-dot" style={{ background: theme.colors.accent }} aria-hidden />
            <h3 className="th-card-title">{theme.name[lang]}</h3>
          </div>
          <p className="th-card-tagline">{theme.tagline[lang]}</p>
          {fields.length > 0 && (
            <ul className="th-card-fields">
              {fields.map((f) => (
                <li key={f}>{THEME_FIELDS[f][lang]}</li>
              ))}
            </ul>
          )}
        </div>
      </Link>
    </article>
  );
}
