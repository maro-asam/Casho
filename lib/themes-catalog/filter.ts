// The gallery's filters (casho.store/themes): fields, styles, live demo and
// search, kept in the URL so a filtered page can be shared. Pure functions.

import { THEME_CATALOG, THEME_FIELD_ORDER, THEME_STYLE_ORDER, matchesQuery, type CatalogTheme, type ThemeFieldId, type ThemeStyleId } from "./catalog";

export type ThemeSort = "featured" | "popular" | "newest";
export const THEME_SORTS: ThemeSort[] = ["featured", "popular", "newest"];

export type ThemeFilters = {
  /** Any of these fields (empty = all). */
  fields: ThemeFieldId[];
  /** Any of these styles (empty = all). */
  styles: ThemeStyleId[];
  /** Only themes whose demo store is open now. */
  live: boolean;
  query: string;
  sort: ThemeSort;
};

export type FilterContext = {
  /** Slugs of the demo stores open now. */
  live: ReadonlySet<string>;
  /** Theme ids, most used first. */
  popular: string[];
};

export const NO_FILTERS: ThemeFilters = { fields: [], styles: [], live: false, query: "", sort: "featured" };

export function isLive(theme: CatalogTheme, live: ReadonlySet<string>): boolean {
  return !!theme.demo && live.has(theme.demo);
}

function matches(t: CatalogTheme, f: ThemeFilters, ctx: FilterContext): boolean {
  if (f.fields.length > 0 && !f.fields.some((x) => t.fields.includes(x))) return false;
  if (f.styles.length > 0 && !f.styles.includes(t.style)) return false;
  if (f.live && !isLive(t, ctx.live)) return false;
  return matchesQuery(t, f.query);
}

/** How well a theme fits the picked fields: 0 = made for one of them first. */
function fit(t: CatalogTheme, fields: ThemeFieldId[]): number {
  const places = fields.map((x) => t.fields.indexOf(x)).filter((i) => i >= 0);
  return places.length > 0 ? Math.min(...places) : 0;
}

/**
 * The themes to show, in order. "featured" puts the themes made for the picked
 * field first, then those with real screenshots, then the most used.
 */
export function filterThemes(f: ThemeFilters, ctx: FilterContext): CatalogTheme[] {
  const rank = (t: CatalogTheme) => {
    const i = ctx.popular.indexOf(t.id);
    return i < 0 ? ctx.popular.length : i;
  };
  const shipped = (t: CatalogTheme) => THEME_CATALOG.indexOf(t);
  const list = THEME_CATALOG.filter((t) => matches(t, f, ctx));
  if (f.sort === "newest") return list.sort((a, b) => shipped(b) - shipped(a));
  if (f.sort === "popular") return list.sort((a, b) => rank(a) - rank(b));
  return list.sort((a, b) => fit(a, f.fields) - fit(b, f.fields) || Number(!!b.shot) - Number(!!a.shot) || rank(a) - rank(b));
}

/** How many themes each option would show, given the other groups' choices. */
export function countOptions(f: ThemeFilters, ctx: FilterContext) {
  const count = (over: Partial<ThemeFilters>) => THEME_CATALOG.filter((t) => matches(t, { ...f, ...over }, ctx)).length;
  return {
    fields: Object.fromEntries(THEME_FIELD_ORDER.map((id) => [id, count({ fields: [id] })])) as Record<ThemeFieldId, number>,
    styles: Object.fromEntries(THEME_STYLE_ORDER.map((id) => [id, count({ styles: [id] })])) as Record<ThemeStyleId, number>,
    live: count({ live: true }),
  };
}

/** Filters that narrow the list (sort and search aren't counted). */
export function activeCount(f: ThemeFilters): number {
  return f.fields.length + f.styles.length + (f.live ? 1 : 0);
}

export function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

/** `field=fashion,beauty&style=bold&live=1&q=…&sort=newest`; unknown values are dropped. */
export function readFilters(search: string): ThemeFilters {
  const p = new URLSearchParams(search);
  const pick = <T extends string>(key: string, allowed: T[]) => {
    const values = (p.get(key) ?? "").split(",");
    return allowed.filter((x) => values.includes(x));
  };
  return {
    fields: pick("field", THEME_FIELD_ORDER),
    styles: pick("style", THEME_STYLE_ORDER),
    live: p.get("live") === "1",
    query: (p.get("q") ?? "").slice(0, 80),
    sort: THEME_SORTS.find((s) => s === p.get("sort")) ?? "featured",
  };
}

/** Writes the filters into an existing query string, leaving other params (ref, utm) alone. */
export function writeFilters(f: ThemeFilters, search = ""): string {
  const p = new URLSearchParams(search);
  const set = (key: string, value: string) => (value ? p.set(key, value) : p.delete(key));
  set("field", f.fields.join(","));
  set("style", f.styles.join(","));
  set("live", f.live ? "1" : "");
  set("q", f.query.trim());
  set("sort", f.sort === "featured" ? "" : f.sort);
  return p.toString().replaceAll("%2C", ",");
}
