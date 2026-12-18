// ─────────────────────────────────────────────────────────────────────────────
//  Casho Beit — a piece's spec card, read from the merchant's own details
//
//  Furniture is bought by its measurements. The product form's «خصائص مخصصة»
//  (`product.attributes`) already holds them as the merchant typed them:
//  "العرض: 220", "الأبعاد: 220×92×84 سم", "الخامة: زان", "الضمان: 5 سنين".
//  This reads those rows into width / depth / height plus material and
//  warranty, and hands back the rows it didn't use so the details list
//  doesn't repeat them. Pure: no DOM, no i18n — the page labels the slots.
// ─────────────────────────────────────────────────────────────────────────────

import type { ProductAttribute } from "@/lib/products/attributes";

export type DimKey = "width" | "depth" | "height";
export type FurnitureSpecs = {
  /** Each measurement as display text, the unit added when the merchant typed a bare number. */
  dims: Partial<Record<DimKey, string>>;
  material: string | null;
  warranty: string | null;
  /** The rows the card didn't use, in the merchant's order. */
  rest: ProductAttribute[];
};

// Letter folding for matching keys (alef forms → ا, ta marbuta → ه), built
// from code points so no Arabic literal reads as page text.
const ALEF = String.fromCharCode(0x0627);
const HA = String.fromCharCode(0x0647);
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "") // harakat, tatweel
    .replace(/[\u0622\u0623\u0625]/g, ALEF)
    .replace(/\u0629/g, HA)
    .replace(/[:：.\-_()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const KEYS: Record<DimKey | "all" | "material" | "warranty", RegExp> = {
  width: /^(ال)?(عرض|طول)( .*)?$|^(width|length|w|l)( .*)?$/,
  depth: /^(ال)?عمق( .*)?$|^(depth|d)( .*)?$/,
  height: /^(ال)?ارتفاع( .*)?$|^(height|h)( .*)?$/,
  all: /^(ال)?(ابعاد|مقاسات|مقاس)( .*)?$|^(dimensions?|size|measurements?)( .*)?$/,
  material: /^(ال)?(خامه|خامات|ماده|قماش|خشب|تنجيد)( .*)?$|^(materials?|fabric|wood|upholstery)( .*)?$/,
  warranty: /^(ال)?ضمان( .*)?$|^(warranty|guarantee)( .*)?$/,
};

const toLatinDigits = (s: string) => s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/** "220" → "220 سم" (the unit comes from the page, translated); anything with letters (a unit, a range, words) stays as typed. */
export function withUnit(value: string, unit: string): string {
  const v = value.trim();
  return /^[\d\u0660-\u0669\u06F0-\u06F9]+([.,٫][\d\u0660-\u0669\u06F0-\u06F9]+)?$/.test(v) ? `${v} ${unit}` : v;
}

/** "220×92×84 سم" / "220 x 92 x 84" / "220*92*84cm" → three numbers in order
 *  width, depth, height (two numbers → width, height), with the unit typed
 *  after them (else `defaultUnit`). Null when the value isn't a plain triple. */
export function parseTriple(value: string, defaultUnit: string): Partial<Record<DimKey, string>> | null {
  const v = toLatinDigits(value).replace(/٫/g, ".").trim();
  const m = v.match(/^(\d+(?:[.,]\d+)?)\s*[×xX*✕/]\s*(\d+(?:[.,]\d+)?)(?:\s*[×xX*✕/]\s*(\d+(?:[.,]\d+)?))?\s*([^\d\s].*)?$/);
  if (!m) return null;
  const unit = (m[4] || defaultUnit).trim();
  if (unit.length > 6) return null;
  const [a, b, c] = [m[1], m[2], m[3]];
  return c ? { width: `${a} ${unit}`, depth: `${b} ${unit}`, height: `${c} ${unit}` } : { width: `${a} ${unit}`, height: `${b} ${unit}` };
}

/** `unit` is the page's word for centimetres (st("سم")), added to bare numbers. */
export function readFurnitureSpecs(attributes: ProductAttribute[], unit: string): FurnitureSpecs {
  const out: FurnitureSpecs = { dims: {}, material: null, warranty: null, rest: [] };
  for (const a of attributes) {
    const k = norm(a.key);
    const dim = (["width", "depth", "height"] as const).find((d) => KEYS[d].test(k));
    if (dim && !out.dims[dim]) {
      out.dims[dim] = withUnit(a.value, unit);
      continue;
    }
    if (KEYS.all.test(k)) {
      const t = parseTriple(a.value, unit);
      if (t && Object.keys(out.dims).length === 0) {
        out.dims = t;
        continue;
      }
    }
    if (!out.material && KEYS.material.test(k)) {
      out.material = a.value;
      continue;
    }
    if (!out.warranty && KEYS.warranty.test(k)) {
      out.warranty = a.value;
      continue;
    }
    out.rest.push(a);
  }
  return out;
}

/** The card shows when there's at least one measurement, or both a material and a warranty. */
export const hasSpecCard = (s: FurnitureSpecs) => Object.keys(s.dims).length > 0 || Boolean(s.material && s.warranty);
