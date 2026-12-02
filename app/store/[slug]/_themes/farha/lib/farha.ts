// What Casho Farha adds on top of plain store data: the coming occasions
// (real calendar dates, Hijri ones marked approximate), budgets cut from the
// store's own prices, color swatches from the colors' names, and pre-written
// WhatsApp messages. Nothing here invents a claim about a product.

import type { CategoryLink } from "../../types";
import { swatchColor } from "../../shared/colors";
import { st } from "@/lib/i18n/storefront";

// ─── WhatsApp hand-offs ──────────────────────────────────────────────────────

/** wa.me link with a pre-written message. */
export function waWith(href: string, text: string) {
  return `${href}?text=${encodeURIComponent(text)}`;
}

/** Share link with no recipient: WhatsApp opens its contact picker. */
export function waShare(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function askAboutMessage(productName: string) {
  return st("السلام عليكم، عندي استفسار عن: {0}", productName);
}

export function joinMessage(storeName: string) {
  return st("السلام عليكم، عايز أعرف كل جديد {0} أول بأول.", storeName);
}

/** "Drop a hint": the shopper sends a gift they'd love to someone who might give it. */
export function hintMessage(productName: string, url: string, storeName: string) {
  return st("شوفت الهدية دي في {0} ونفسي فيها 🎁\n{1}\n{2}", storeName, productName, url);
}

/** The whole wishlist, one line per gift. */
export function wishlistMessage(items: { name: string; url: string }[], storeName: string) {
  const lines = items.map((it, i) => `${i + 1}. ${it.name}\n${it.url}`);
  return st("دي قايمة أمنياتي من {0} ✨\n\n{1}", storeName, lines.join("\n\n"));
}

export function giftHelpMessage(storeName: string, budget?: string, kind?: string) {
  const parts = [budget && st("الميزانية: {0}", budget), kind && st("النوع: {0}", kind)].filter(Boolean).join(" · ");
  return st("السلام عليكم، محتاج مساعدة أختار هدية من {0}{1}.", storeName, parts ? ` (${parts})` : "");
}

export function occasionMessage(storeName: string, occasion: string) {
  return st("السلام عليكم، محتاج هدية لـ{0} من {1}.", occasion, storeName);
}

// ─── Colors ──────────────────────────────────────────────────────────────────

/** Swatch paint for an option label: the color its name says, or null. */
export function swatchFill(label: string): string | null {
  return swatchColor(label);
}

// A scent, flavor or print sold through the "color" option.
const VARIETY = /(مشجر|مورد|منقوش|شوكول|فانيل|فراول|عود|مسك|ورد|لافندر|ياسمين|كراميل|بندق|مكسرات)(?!ي)|\b(floral|print|vanilla|chocolate|rose|lavender|jasmine|oud|musk)\b/i;

/** Values sold through the "color" option that aren't colors (scents, flavors,
 *  prints, anything nobody can paint) are picked from boxes, not dots. */
export const isVariety = (values: string[]) => values.length > 0 && (values.some((v) => VARIETY.test(v)) || !values.some((v) => swatchFill(v)));

// ─── Budgets ─────────────────────────────────────────────────────────────────

export type Budget = { min: number; max: number };

/** Round to a figure a shop would print: 1, 2, 2.5 or 5 × 10ⁿ. */
export function niceRound(v: number) {
  if (v <= 0) return 0;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n < 1.5 ? 1 : n < 2.25 ? 2 : n < 3.75 ? 2.5 : n < 7.5 ? 5 : 10;
  return step * p;
}

/** Up to three budgets that split the store's real prices into thirds
 *  ("أقل من ٥٠٠", "٥٠٠ – ١٠٠٠", "أكتر من ١٠٠٠"). `max: 0` means no ceiling.
 *  Fewer than three distinct prices, or a narrow spread, gives none. */
export function budgetTiers(prices: number[]): Budget[] {
  const sorted = [...new Set(prices.filter((p) => p > 0))].sort((a, b) => a - b);
  if (sorted.length < 3) return [];
  const lo = sorted[0];
  const hi = sorted[sorted.length - 1];
  if (hi < lo * 1.6) return [];
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const a = niceRound(at(1 / 3));
  const b = niceRound(at(2 / 3));
  const cuts = [a, b].filter((c, i, all) => c > lo && c < hi && all.indexOf(c) === i);
  if (cuts.length === 0) return [];
  const tiers: Budget[] = [{ min: 0, max: cuts[0] }];
  if (cuts.length === 2) tiers.push({ min: cuts[0], max: cuts[1] });
  tiers.push({ min: cuts[cuts.length - 1], max: 0 });
  return tiers;
}

export const inBudget = (price: number, b: Budget) => price >= b.min && (b.max === 0 || price <= b.max);

// ─── Occasions ───────────────────────────────────────────────────────────────

export type OccasionId = "newYear" | "copticChristmas" | "valentine" | "mothersDay" | "ramadan" | "eidFitr" | "eidAdha" | "christmas";

type OccasionDef = {
  id: OccasionId;
  /** Gregorian month/day, or the Hijri (Umm al-Qura) month/day. */
  calendar: "gregorian" | "hijri";
  month: number;
  day: number;
  /** A category of the store's whose name says it's for this occasion. */
  match: RegExp;
};

const OCCASIONS: OccasionDef[] = [
  { id: "newYear", calendar: "gregorian", month: 1, day: 1, match: /رأس السنة|راس السنة|السنة الجديدة|new\s*year/i },
  { id: "copticChristmas", calendar: "gregorian", month: 1, day: 7, match: /الميلاد|كريسماس|كريسمس|christmas|xmas/i },
  { id: "valentine", calendar: "gregorian", month: 2, day: 14, match: /الحب|فالنتا|فلانتا|valentin|love/i },
  { id: "mothersDay", calendar: "gregorian", month: 3, day: 21, match: /الأم|الام|ماما|أمهات|امهات|mother|mom/i },
  { id: "ramadan", calendar: "hijri", month: 9, day: 1, match: /رمضان|ramadan/i },
  { id: "eidFitr", calendar: "hijri", month: 10, day: 1, match: /عيد الفطر|العيد|عيدية|eid/i },
  { id: "eidAdha", calendar: "hijri", month: 12, day: 10, match: /عيد الأضحى|عيد الاضحى|الأضحى|العيد|eid/i },
  { id: "christmas", calendar: "gregorian", month: 12, day: 25, match: /كريسماس|كريسمس|christmas|xmas/i },
];

export function occasionName(id: OccasionId) {
  switch (id) {
    case "newYear":
      return st("رأس السنة");
    case "copticChristmas":
      return st("عيد الميلاد المجيد");
    case "valentine":
      return st("عيد الحب");
    case "mothersDay":
      return st("عيد الأم");
    case "ramadan":
      return st("رمضان");
    case "eidFitr":
      return st("عيد الفطر");
    case "eidAdha":
      return st("عيد الأضحى");
    case "christmas":
      return st("الكريسماس");
  }
}

const DAY = 86_400_000;

/** Midnight UTC of a calendar day — dates are compared as whole days. */
const dayStart = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);

let hijri: Intl.DateTimeFormat | null | undefined;
/** Umm al-Qura month/day of a UTC day, or null where the runtime lacks the calendar. */
function hijriOf(t: number): { month: number; day: number } | null {
  if (hijri === undefined) {
    try {
      hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", day: "numeric", timeZone: "UTC" });
      if (hijri.resolvedOptions().calendar !== "islamic-umalqura") hijri = null;
    } catch {
      hijri = null;
    }
  }
  if (!hijri) return null;
  const parts = hijri.formatToParts(new Date(t));
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return Number.isFinite(month) && Number.isFinite(day) ? { month, day } : null;
}

export type UpcomingOccasion = {
  id: OccasionId;
  /** The day, as UTC midnight. */
  date: number;
  /** Whole days from `today` (0 = today). */
  days: number;
  /** Hijri dates follow the moon sighting: shown as approximate. */
  approx: boolean;
};

/** The next `count` occasions from `today` (a local calendar day), soonest
 *  first, each within the coming year. Hijri ones are skipped when the
 *  runtime has no Umm al-Qura calendar. */
export function upcomingOccasions(today: { year: number; month: number; day: number }, count = 4): UpcomingOccasion[] {
  const start = dayStart(today.year, today.month, today.day);
  const found: UpcomingOccasion[] = [];
  for (const o of OCCASIONS) {
    if (o.calendar === "gregorian") {
      let t = dayStart(today.year, o.month, o.day);
      if (t < start) t = dayStart(today.year + 1, o.month, o.day);
      found.push({ id: o.id, date: t, days: Math.round((t - start) / DAY), approx: false });
    } else {
      for (let i = 0; i <= 366; i++) {
        const t = start + i * DAY;
        const h = hijriOf(t);
        if (!h) break;
        if (h.month === o.month && h.day === o.day) {
          found.push({ id: o.id, date: t, days: i, approx: true });
          break;
        }
      }
    }
  }
  return found.sort((a, b) => a.date - b.date).slice(0, count);
}

/** Today in Cairo as "Y-M-D": the server's first guess for the occasions
 *  (the shopper's own day takes over in the browser, see lib/today). */
export function serverDay(timeZone = "Africa/Cairo") {
  const parts = new Intl.DateTimeFormat("en-u-ca-gregory-nu-latn", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "1";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The store's category for an occasion (by its name), if it has one with products. */
export function occasionCategory(id: OccasionId, categories: CategoryLink[]) {
  const def = OCCASIONS.find((o) => o.id === id);
  if (!def) return null;
  return categories.find((c) => c.productCount > 0 && def.match.test(c.name)) ?? null;
}
