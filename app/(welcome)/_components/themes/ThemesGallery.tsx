"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { THEME_FIELDS, THEME_STYLES, THEME_STYLE_ORDER, usedFields } from "@/lib/themes-catalog/catalog";
import { NO_FILTERS, THEME_SORTS, activeCount, countOptions, filterThemes, isLive, readFilters, toggle, writeFilters, type FilterContext, type ThemeFilters, type ThemeSort } from "@/lib/themes-catalog/filter";
import SectionHead from "../apple/SectionHead";
import ThemeCard from "./ThemeCard";
import { countLabel, fill, useThemesCopy } from "./copy";

type Update = (next: Partial<ThemeFilters>) => void;

/** Every theme with its filters: a side panel on wide screens, a bottom sheet on phones. The filters live in the URL. */
export default function ThemesGallery({ popular, liveDemos }: { popular: string[]; liveDemos: string[] }) {
  const c = useThemesCopy();
  const g = c.gallery;
  const { lang } = useLang();
  const [filters, setFilters] = useState<ThemeFilters>(NO_FILTERS);
  const sheet = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLElement>(null);

  const ctx = useMemo<FilterContext>(() => ({ live: new Set(liveDemos), popular }), [liveDemos, popular]);
  const shown = useMemo(() => filterThemes(filters, ctx), [filters, ctx]);
  const active = activeCount(filters);

  // The page is static, so the URL's filters are read once it's in the browser (and on back / forward).
  useEffect(() => {
    const read = () => setFilters(readFilters(window.location.search));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const update: Update = (next) => {
    const merged = { ...filters, ...next };
    setFilters(merged);
    const query = writeFilters(merged, window.location.search);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    // A shorter list can leave the reader below it: bring the results back into view.
    if (top.current && top.current.getBoundingClientRect().top < -200) top.current.scrollIntoView({ block: "start" });
  };
  const reset = () => update({ fields: [], styles: [], live: false, query: "" });

  const chips: { key: string; label: string; without: Partial<ThemeFilters> }[] = [
    ...filters.fields.map((id) => ({ key: id, label: THEME_FIELDS[id][lang], without: { fields: toggle(filters.fields, id) } })),
    ...filters.styles.map((id) => ({ key: id, label: THEME_STYLES[id][lang], without: { styles: toggle(filters.styles, id) } })),
    ...(filters.live ? [{ key: "live", label: g.live, without: { live: false } }] : []),
  ];

  return (
    <section ref={top} id="all-themes" aria-labelledby="themes-all" className="al-section th-gallery">
      <SectionHead id="themes-all" title={g.title} />
      <div className="th-wrap al-body">
        <div className="th-bar">
          <label className="th-search">
            <Search className="size-[18px] shrink-0" aria-hidden />
            <input type="search" value={filters.query} onChange={(e) => update({ query: e.target.value })} placeholder={g.search} aria-label={g.search} />
            {filters.query && (
              <button type="button" onClick={() => update({ query: "" })} aria-label={g.clearSearch}>
                <X className="size-4" />
              </button>
            )}
          </label>
          <button type="button" className="al-btn al-btn-gray th-open-filters" onClick={() => sheet.current?.showModal()}>
            <SlidersHorizontal className="size-[18px]" aria-hidden />
            {g.filters}
            {active > 0 && <b>{active}</b>}
          </button>
        </div>

        <div className="th-cols">
          <aside className="th-side" aria-label={g.filters}>
            <Options filters={filters} ctx={ctx} update={update} idPrefix="side" />
          </aside>

          <div className="min-w-0">
            <div className="th-status">
              <p aria-live="polite">{countLabel(c, shown.length)}</p>
              <label className="th-sort">
                <span>{g.sort}</span>
                <select value={filters.sort} onChange={(e) => update({ sort: e.target.value as ThemeSort })}>
                  {THEME_SORTS.map((s) => (
                    <option key={s} value={s}>
                      {g.sorts[s]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {chips.length > 0 && (
              <div className="th-active">
                {chips.map((chip) => (
                  <button key={chip.key} type="button" className="al-chip" aria-pressed onClick={() => update(chip.without)} aria-label={fill(g.remove, chip.label)}>
                    {chip.label}
                    <X className="size-3.5" aria-hidden />
                  </button>
                ))}
                <button type="button" className="al-link th-reset" onClick={reset}>
                  {g.reset}
                </button>
              </div>
            )}

            {shown.length > 0 ? (
              <div className="th-grid">
                {shown.map((t, i) => (
                  <ThemeCard key={t.id} theme={t} live={isLive(t, ctx.live)} priority={i < 2} />
                ))}
              </div>
            ) : (
              <div className="al-tile th-empty">
                <p>{g.empty}</p>
                <p>{g.emptyHint}</p>
                <button type="button" className="al-btn al-btn-filled" onClick={reset}>
                  {g.reset}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <dialog ref={sheet} className="th-sheet" aria-label={g.filters} data-lenis-prevent onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="th-sheet-in">
          <header>
            <h2>{g.filters}</h2>
            <button type="button" onClick={() => sheet.current?.close()} aria-label={g.close}>
              <X className="size-5" />
            </button>
          </header>
          <div className="th-sheet-body">
            <Options filters={filters} ctx={ctx} update={update} idPrefix="sheet" />
          </div>
          <footer>
            <button type="button" className="al-btn al-btn-filled" onClick={() => sheet.current?.close()}>
              {fill(g.show, countLabel(c, shown.length))}
            </button>
            {active > 0 && (
              <button type="button" className="al-link th-reset" onClick={reset}>
                {g.reset}
              </button>
            )}
          </footer>
        </div>
      </dialog>
    </section>
  );
}

/** The filter groups. Each option says how many themes it would show; one that would show none is disabled. */
function Options({ filters, ctx, update, idPrefix }: { filters: ThemeFilters; ctx: FilterContext; update: Update; idPrefix: string }) {
  const g = useThemesCopy().gallery;
  const { lang } = useLang();
  const n = useMemo(() => countOptions(filters, ctx), [filters, ctx]);

  return (
    <>
      <fieldset className="th-group">
        <legend>{g.field}</legend>
        {usedFields()
          .filter((id) => id !== "general")
          .map((id) => (
            <Option key={id} id={`${idPrefix}-${id}`} label={THEME_FIELDS[id][lang]} count={n.fields[id]} on={filters.fields.includes(id)} toggle={() => update({ fields: toggle(filters.fields, id) })} />
          ))}
      </fieldset>
      <fieldset className="th-group">
        <legend>{g.style}</legend>
        {THEME_STYLE_ORDER.map((id) => (
          <Option key={id} id={`${idPrefix}-${id}`} label={THEME_STYLES[id][lang]} count={n.styles[id]} on={filters.styles.includes(id)} toggle={() => update({ styles: toggle(filters.styles, id) })} />
        ))}
      </fieldset>
      {ctx.live.size > 0 && (
        <div className="th-group">
          <Option id={`${idPrefix}-live`} label={g.live} count={n.live} on={filters.live} toggle={() => update({ live: !filters.live })} />
        </div>
      )}
    </>
  );
}

function Option({ id, label, count, on, toggle }: { id: string; label: string; count: number; on: boolean; toggle: () => void }) {
  return (
    <label htmlFor={id} className="th-option" data-off={count === 0 && !on ? "" : undefined}>
      <input id={id} type="checkbox" checked={on} disabled={count === 0 && !on} onChange={toggle} />
      <span>{label}</span>
      <small>{count}</small>
    </label>
  );
}
