// ─────────────────────────────────────────────────────────────────────────────
//  Fitment — which models a product fits, read from the merchant's own details
//
//  A part is bought by what it fits. The product form's «خصائص مخصصة» holds it
//  as the merchant typed it: "يناسب: تويوتا كورولا 2014-2019، هيونداي النترا
//  2016-2020". This reads those rows into make / model / years, builds the
//  finder's lists out of them, and answers "does this fit mine?". Nothing in it
//  is about cars only: "يناسب: سامسونج S24" or "Fits: HP 107a" read the same
//  way, and a product with no such row simply has no fitment. Pure: no DB.
// ─────────────────────────────────────────────────────────────────────────────

import type { ProductAttribute } from "./attributes";

/** `to: null` with a `from` = still made ("2018+"); both null = every year. */
export type Fit = { make: string; model: string; from: number | null; to: number | null };
export type Fitment = {
  fits: Fit[];
  /** "كل السيارات" / "universal": fits anything. */
  universal: boolean;
  /** The rows it didn't use, in the merchant's order. */
  rest: ProductAttribute[];
};
/** What the shopper has: a make, maybe a model, maybe a year. */
export type Ride = { make: string; model: string; year: number | null };
export type FitFacet = { make: string; models: { name: string; years: number[] }[] };

const MIN_YEAR = 1950;
const MAX_YEAR = 2100;

export const toLatinDigits = (s: string) =>
  s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/** One spelling for comparing names: alef / ya / ta marbuta forms, case, marks. */
export const foldName = (s: string) =>
  toLatinDigits(s)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[^\p{L}\p{N}+]+/gu, " ")
    .trim();

const KEY = /^(يناسب|مناسب ل|(ب)?يركب علي|متوافق( مع)?|(ال)?توافق|(ال)?سيارات المتوافقه|(ال)?موديلات المتوافقه|fits?|fitment|compatib\w*( with)?)( \d+)?$/;
const ANY = /^(كل|جميع|اي|all|any|universal|يونيفرسال)( |$)/;
// Makes written as two words; everything else is "first word = make".
const TWO_WORD = ["لاند روفر", "رينج روفر", "جريت وول", "الفا روميو", "ام جي", "ان جي", "فولكس فاجن", "استون مارتن", "land rover", "range rover", "great wall", "alfa romeo", "aston martin"];
const THREE_WORD = ["بي ام دبليو", "بي واي دي"];

const okYear = (n: number) => n >= MIN_YEAR && n <= MAX_YEAR;

/** "تويوتا كورولا 2014-2019" → a fit; null when there's no model or year in it. */
export function parseFit(text: string): Fit | null {
  let s = toLatinDigits(text).replace(/\s+/g, " ").trim();
  let from: number | null = null;
  let to: number | null = null;
  const range = s.match(/\(?\b(\d{4})\s*(?:-|–|—|\/|:|الي|إلى|الى|لـ?|to)\s*(\d{4})\b\)?/);
  const open = s.match(/\(?\b(\d{4})\s*(?:\+|فيما فوق|وطالع|وأحدث|واحدث|onwards?)\)?/);
  const single = s.match(/\(?\b(\d{4})\b\)?/);
  const cut = (m: RegExpMatchArray) => (s = `${s.slice(0, m.index)} ${s.slice(m.index! + m[0].length)}`.replace(/\s+/g, " ").trim());
  if (range && okYear(+range[1]) && okYear(+range[2])) {
    from = Math.min(+range[1], +range[2]);
    to = Math.max(+range[1], +range[2]);
    cut(range);
  } else if (open && okYear(+open[1])) {
    from = +open[1];
    cut(open);
  } else if (single && okYear(+single[1])) {
    from = to = +single[1];
    cut(single);
  }
  s = s.replace(/\s(من|موديل|from)$/i, "").trim();
  const words = s.split(" ").filter(Boolean);
  if (words.length === 0) return null;
  const starts = (list: string[], n: number) => words.length >= n && list.includes(foldName(words.slice(0, n).join(" ")));
  const n = starts(THREE_WORD, 3) ? 3 : starts(TWO_WORD, 2) ? 2 : 1;
  const make = words.slice(0, n).join(" ");
  const model = words.slice(n).join(" ");
  if (!model && from === null) return null;
  return { make, model, from, to };
}

/** The product's fitment rows, and the details left over. */
export function readFitment(attributes: ProductAttribute[]): Fitment {
  const out: Fitment = { fits: [], universal: false, rest: [] };
  for (const a of attributes) {
    if (!KEY.test(foldName(a.key))) {
      out.rest.push(a);
      continue;
    }
    const before = out.fits.length;
    let any = false;
    for (const part of a.value.split(/[,،؛;|\n]+/)) {
      const text = part.trim();
      if (!text) continue;
      if (ANY.test(foldName(text))) {
        any = true;
        continue;
      }
      const fit = parseFit(text);
      if (fit) out.fits.push(fit);
    }
    out.universal ||= any;
    // Prose under the key ("يناسب: الاستخدام اليومي" is read as a name, a lone word isn't): keep it as a detail.
    if (!any && out.fits.length === before) out.rest.push(a);
  }
  return out;
}

const same = (a: string, b: string) => foldName(a) === foldName(b);

export function fitsRide(f: Pick<Fitment, "fits" | "universal">, ride: Ride): boolean {
  if (f.universal) return true;
  return f.fits.some(
    (x) =>
      same(x.make, ride.make) &&
      (!ride.model || !x.model || same(x.model, ride.model)) &&
      (ride.year === null || x.from === null || (ride.year >= x.from && (x.to === null || ride.year <= x.to))),
  );
}

/** The finder's lists: every make, its models, and each model's years (newest first). */
export function fitFacets(all: Fit[], thisYear: number, locale = "ar"): FitFacet[] {
  const makes = new Map<string, { make: string; models: Map<string, { name: string; years: Set<number> }> }>();
  for (const f of all) {
    const mk = foldName(f.make);
    const entry = makes.get(mk) ?? { make: f.make, models: new Map() };
    makes.set(mk, entry);
    if (!f.model) continue;
    const m = entry.models.get(foldName(f.model)) ?? { name: f.model, years: new Set<number>() };
    entry.models.set(foldName(f.model), m);
    if (f.from !== null) for (let y = f.from; y <= Math.max(f.from, f.to ?? thisYear); y++) m.years.add(y);
  }
  return [...makes.values()]
    .map((e) => ({
      make: e.make,
      models: [...e.models.values()].map((m) => ({ name: m.name, years: [...m.years].sort((a, b) => b - a) })).sort((a, b) => a.name.localeCompare(b.name, locale)),
    }))
    .sort((a, b) => a.make.localeCompare(b.make, locale));
}

/** A finder needs something to choose between. */
export const finderWorks = (facets: FitFacet[]) => facets.length > 1 || facets.some((f) => f.models.length > 1);

/** "2014–2019" / "2018+" / "2016" / "" */
export const yearsLabel = (f: Pick<Fit, "from" | "to">) => (f.from === null ? "" : f.to === null ? `${f.from}+` : f.from === f.to ? String(f.from) : `${f.from}–${f.to}`);

export const rideName = (r: Ride) => [r.make, r.model, r.year].filter(Boolean).join(" ");

// ─── ?fit= ───────────────────────────────────────────────────────────────────

export const rideParam = (r: Ride) => [r.make, r.model, r.year ?? ""].join("~").replace(/~+$/, "");

export function parseRide(raw: string | null | undefined): Ride | null {
  if (!raw) return null;
  const [make = "", model = "", year = ""] = raw.split("~").map((x) => x.trim().slice(0, 60));
  if (!make) return null;
  const y = Number(toLatinDigits(year));
  return { make, model, year: Number.isInteger(y) && okYear(y) ? y : null };
}
