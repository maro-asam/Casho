// The small bits of tailor's sense Clothes adds on top of plain store data:
// color swatches from the colors' own names, size charts and the "اعرف مقاسك"
// estimate, and pre-written WhatsApp messages. Nothing here invents a claim
// about a product: the estimate says it's approximate and points to the chart.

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

/** Asking the store which size fits, with the shopper's numbers when known. */
export function askSizeMessage(productName: string) {
  return st("السلام عليكم، محتاج مساعدة في اختيار مقاس: {0}", productName);
}

export function joinMessage(storeName: string) {
  return st("السلام عليكم، عايز أعرف كل جديد {0} أول بأول.", storeName);
}

/** "Send it to a friend": a piece the shopper wants another opinion on. */
export function hintMessage(productName: string, url: string, storeName: string) {
  return st("شوفت القطعة دي في {0} وعجبتني، إيه رأيك؟\n{1}\n{2}", storeName, productName, url);
}

/** The whole wishlist, one line per piece. */
export function wishlistMessage(items: { name: string; url: string }[], storeName: string) {
  const lines = items.map((it, i) => `${i + 1}. ${it.name}\n${it.url}`);
  return st("دي القطع اللي حفظتها من {0}\n\n{1}", storeName, lines.join("\n\n"));
}

// ─── Colors ──────────────────────────────────────────────────────────────────

/** Swatch paint for an option label: the color its name says, or null. */
export function swatchFill(label: string): string | null {
  return swatchColor(label);
}

// A print, fit or scent word sold through the "color" option.
const VARIETY = /(مشجر|مورد|كاروه|مقلم|سادة|منقوش|ليوبارد|نمر|جينز|دينم|شوكول|فانيل|فراول|عود|مسك)(?!ي)|\b(floral|plaid|striped|print|denim|leopard)\b/i;

/** Values sold through the "color" option that aren't colors (prints, fits,
 *  anything nobody can paint) are picked from boxes, not dots. */
export const isVariety = (values: string[]) => values.length > 0 && (values.some((v) => VARIETY.test(v)) || !values.some((v) => swatchFill(v)));

// ─── Sizes ───────────────────────────────────────────────────────────────────

export function toLatinDigits(s: string) {
  return s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** The letter scale, smallest first. */
export const LETTERS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"] as const;
export type Letter = (typeof LETTERS)[number];

// Arabic spellings shops use for the letters ("لارج", "اكس لارج", "٢ اكس").
const ARABIC_LETTERS: [RegExp, Letter][] = [
  [/^(?:اكس\s*اكس\s*اكس\s*لارج|3\s*اكس\s*لارج|3\s*اكس)$/, "3XL"],
  [/^(?:اكس\s*اكس\s*لارج|2\s*اكس\s*لارج|2\s*اكس|دبل\s*اكس\s*لارج)$/, "XXL"],
  [/^(?:اكس\s*لارج|إكس\s*لارج)$/, "XL"],
  [/^لارج$/, "L"],
  [/^(?:ميديم|ميديوم|مديم|وسط)$/, "M"],
  [/^(?:سمول|صغير)$/, "S"],
  [/^(?:اكس\s*سمول|إكس\s*سمول)$/, "XS"],
];

/** The canonical letter a size label names ("xl", "2XL", "XXXL", "اكس لارج"
 *  → XL / XXL / 3XL / XL), or null when it isn't a letter size. */
export function letterOf(label: string): Letter | null {
  const raw = toLatinDigits(label).trim();
  for (const [re, letter] of ARABIC_LETTERS) if (re.test(raw)) return letter;
  const s = raw.toUpperCase().replace(/[\s-]+/g, "");
  if ((LETTERS as readonly string[]).includes(s)) return s as Letter;
  const many = s.match(/^(X{2,5})(S|L)$/);
  if (many) {
    const n = many[1].length;
    if (many[2] === "S") return n === 2 ? "XXS" : null;
    return n === 2 ? "XXL" : (`${n}XL` as Letter);
  }
  const counted = s.match(/^([2-5])X(S|L)$/);
  if (counted) {
    const n = Number(counted[1]);
    if (counted[2] === "S") return n === 2 ? "XXS" : null;
    return n === 2 ? "XXL" : (`${n}XL` as Letter);
  }
  return null;
}

export const isLetterSizes = (sizes: string[]) => sizes.length > 0 && sizes.every((s) => letterOf(s));

const SHOE = /(حذاء|احذية|أحذية|جزم|كوتشي|سنيكر|سنيكرز|صندل|صنادل|شبشب|بوت|هاف\s*بوت|لوفر|باليرينا|كعب|shoe|sneaker|boot|sandal|loafer|slipper|heel|trainer)/i;

/** Every size is a whole EU shoe number (34–48). */
export const isShoeSizes = (sizes: string[]) =>
  sizes.length > 0 &&
  sizes.every((s) => {
    const n = Number(toLatinDigits(s).trim().replace(",", "."));
    return Number.isFinite(n) && n >= 34 && n <= 48;
  });

/** Which size guide a product gets: letters → the clothing chart, EU numbers on
 *  shoes (by the product's or category's name) → foot lengths, anything else
 *  (waist sizes, ages, "مقاس واحد") → none. */
export function sizeGuideKind(sizes: string[], names: (string | null | undefined)[]): "letters" | "shoes" | null {
  if (isLetterSizes(sizes)) return "letters";
  if (isShoeSizes(sizes) && names.some((n) => n && SHOE.test(n))) return "shoes";
  return null;
}

export type Fit = "women" | "men";
type Range = readonly [number, number];
export type ChartRow = { size: Letter; chest: Range; waist: Range; hips?: Range };

/** Body measurements (cm) on the common EU ready-to-wear scale. */
export const CHART: Record<Fit, ChartRow[]> = {
  women: [
    { size: "XS", chest: [80, 84], waist: [62, 66], hips: [88, 92] },
    { size: "S", chest: [84, 88], waist: [66, 70], hips: [92, 96] },
    { size: "M", chest: [88, 92], waist: [70, 74], hips: [96, 100] },
    { size: "L", chest: [92, 98], waist: [74, 80], hips: [100, 106] },
    { size: "XL", chest: [98, 104], waist: [80, 86], hips: [106, 112] },
    { size: "XXL", chest: [104, 110], waist: [86, 92], hips: [112, 118] },
    { size: "3XL", chest: [110, 116], waist: [92, 98], hips: [118, 124] },
  ],
  men: [
    { size: "XS", chest: [84, 88], waist: [70, 74] },
    { size: "S", chest: [88, 94], waist: [74, 80] },
    { size: "M", chest: [94, 100], waist: [80, 86] },
    { size: "L", chest: [100, 106], waist: [86, 92] },
    { size: "XL", chest: [106, 112], waist: [92, 98] },
    { size: "XXL", chest: [112, 118], waist: [98, 104] },
    { size: "3XL", chest: [118, 124], waist: [104, 110] },
  ],
};

/** The chart rows a product needs: from its smallest letter to its largest. */
export function chartRows(fit: Fit, sizes: string[]) {
  const idx = sizes.map((s) => letterOf(s)).filter((l): l is Letter => !!l).map((l) => LETTERS.indexOf(l));
  const rows = CHART[fit];
  if (idx.length === 0) return rows;
  const lo = Math.min(...idx);
  const hi = Math.max(...idx);
  const picked = rows.filter((r) => {
    const i = LETTERS.indexOf(r.size);
    return i >= lo && i <= hi;
  });
  return picked.length > 0 ? picked : rows;
}

/** EU shoe size → foot length in cm (the Paris point is ⅔ cm; the shoe is
 *  about 1.5 cm longer than the foot), to the nearest half centimetre. */
export function footLength(eu: number) {
  return Math.round((eu * (2 / 3) - 1.5) * 2) / 2;
}

// Upper weight bound (kg, at the reference height) of each size, XS → 3XL;
// anything heavier is 4XL.
const WEIGHT_BOUNDS: Record<Fit, number[]> = {
  women: [47, 54, 62, 70, 79, 88, 98],
  men: [55, 63, 72, 81, 90, 100, 112],
};
const REF_HEIGHT: Record<Fit, number> = { women: 162, men: 175 };
const FINDER_SIZES: Letter[] = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];

export type SizeEstimate = {
  size: Letter;
  /** The next size up when the shopper sits near the top of this one. */
  roomy: Letter | null;
};

/** An approximate letter size from height and weight: the weight, nudged by
 *  how far the shopper is from an average height (taller needs more length),
 *  read against common ready-to-wear bounds. Null outside human ranges. */
export function estimateSize(heightCm: number, weightKg: number, fit: Fit): SizeEstimate | null {
  if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg)) return null;
  if (heightCm < 140 || heightCm > 215 || weightKg < 35 || weightKg > 200) return null;
  const score = weightKg + (heightCm - REF_HEIGHT[fit]) * 0.3;
  const bounds = WEIGHT_BOUNDS[fit];
  let i = bounds.findIndex((b) => score <= b);
  if (i === -1) i = bounds.length;
  const size = FINDER_SIZES[i];
  const top = bounds[i];
  const roomy = top !== undefined && top - score <= 2 ? FINDER_SIZES[i + 1] ?? null : null;
  return { size, roomy };
}

/** The store's own label for a letter ("xl" for XL), if it sells that size. */
export function storeLabelFor(letter: Letter, sizes: string[]) {
  return sizes.find((s) => letterOf(s) === letter) ?? null;
}

/** Every letter size across the store's products, smallest first, with the
 *  store's own spelling. */
export function storeLetters(sizeLists: string[][]) {
  const seen = new Map<Letter, string>();
  for (const list of sizeLists) {
    for (const s of list) {
      const l = letterOf(s);
      if (l && !seen.has(l)) seen.set(l, s);
    }
  }
  return [...seen.entries()].sort((a, b) => LETTERS.indexOf(a[0]) - LETTERS.indexOf(b[0])).map(([letter, label]) => ({ letter, label }));
}

// ─── Home sections built from the page's own products ───────────────────────

type Piece = { id: string; categoryName: string | null; stock: number; isFeatured: boolean };

/** «تسوّق حسب القسم» tabs: the sections with the most pieces among the
 *  products the page loaded (at least 2 each), biggest first, up to 5 tabs of
 *  up to 8 pieces; in-stock pieces lead each tab. Fewer than 2 tabs → []. */
export function categoryTabs<T extends Piece>(products: T[], maxTabs = 5, perTab = 8): { name: string; products: T[] }[] {
  const seen = new Set<string>();
  const groups = new Map<string, T[]>();
  for (const p of products) {
    if (seen.has(p.id) || !p.categoryName?.trim()) continue;
    seen.add(p.id);
    const key = p.categoryName.trim();
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const tabs = [...groups.entries()]
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, maxTabs)
    .map(([name, list]) => ({ name, products: [...list.filter((p) => p.stock > 0), ...list.filter((p) => p.stock <= 0)].slice(0, perTab) }));
  return tabs.length >= 2 ? tabs : [];
}

/** «اشتري اللوك» pieces: in stock, one per section (a look is a top, a
 *  bottom, shoes… not four shirts), featured first, up to 4. */
export function lookPieces<T extends Piece>(products: T[], max = 4): T[] {
  const seen = new Set<string>();
  const sections = new Set<string>();
  const out: T[] = [];
  const ordered = [...products.filter((p) => p.isFeatured), ...products.filter((p) => !p.isFeatured)];
  for (const p of ordered) {
    if (out.length >= max) break;
    if (seen.has(p.id) || p.stock <= 0) continue;
    seen.add(p.id);
    const key = p.categoryName?.trim() || p.id;
    if (sections.has(key)) continue;
    sections.add(key);
    out.push(p);
  }
  return out;
}

/** The card's sizes strip (product/SizeQuick) fits a piece in stock with
 *  sizes to pick from (up to 7, so they fit) and at most one color. */
export function sizeQuickFits(p: { stock: number; sizes: string[]; colors: string[] }) {
  return p.stock > 0 && p.sizes.length > 0 && p.sizes.length <= 7 && p.colors.length <= 1;
}
