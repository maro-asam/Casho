// ─────────────────────────────────────────────────────────────────────────────
//  Marsam — what a product says about itself as a service
//
//  Designers describe a service in the product form's «خصائص مخصصة»
//  (Product.attributes): «مدة التسليم: ٣ أيام», «التعديلات: ٢»,
//  «الملفات: AI, PDF, PNG», «يشمل: شعار، كارت، دليل ألوان»… This reads those
//  lines (Arabic or English keys, any digits) into a profile the cards, the
//  inspector on the product page and the packages table show. A product with
//  none of them is just a product: everything here is optional. Pure, no I/O.
// ─────────────────────────────────────────────────────────────────────────────

import type { ProductAttribute } from "@/lib/products/attributes";

export type Measure = { label: string; count: number | null };

export type ServiceProfile = {
  /** «٣ أيام» → 3; hours round up to days; weeks are 7. */
  delivery: Measure | null;
  /** count null = unlimited («غير محدودة»), or a value with no number in it. */
  revisions: (Measure & { unlimited: boolean }) | null;
  concepts: Measure | null;
  /** File types as extensions ("AI", "PDF") or words the merchant wrote. */
  formats: string[];
  /** What the package includes, one item per entry. */
  includes: string[];
  tools: string[];
  license: string | null;
  /** The attributes not read above, in the merchant's order. */
  rest: ProductAttribute[];
  /** Made to order: it has a delivery time, revisions or concepts. */
  isService: boolean;
};

export type ServiceField = "delivery" | "revisions" | "concepts" | "formats" | "includes" | "tools" | "license";

// Keys are compared without diacritics, tatweel or case, and with the Arabic
// letter variants folded (أ/إ/آ → ا, ة → ه, ى → ي). Code points, so the
// storefront's text checker doesn't take single letters for copy.
const ALEF = String.fromCharCode(0x0627);
const HEH = String.fromCharCode(0x0647);
const YEH = String.fromCharCode(0x064a);

export function foldKey(key: string) {
  return key
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآ]/g, ALEF)
    .replace(/ة/g, HEH)
    .replace(/ى/g, YEH)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const FIELD_KEYS: [ServiceField, RegExp][] = [
  ["delivery", /(مده|وقت|ميعاد)? ?(التسليم|التنفيذ|تسليم|التوصيل الرقمي)|\bdelivery\b|turnaround|lead time/],
  ["revisions", /تعديل|التعديلات|مراجعات|\brevisions?\b|\bedits\b/],
  ["concepts", /مقترح|المقترحات|افكار|الافكار|نماذج مبدئيه|\bconcepts?\b|\bdrafts?\b|initial designs?/],
  ["formats", /الملفات|ملفات|صيغ|الصيغ|صيغه|امتداد|\bfiles?\b|\bformats?\b|file types?/],
  ["includes", /يشمل|بيشمل|تشمل|بتشمل|المحتوي|محتوي|مكونات|\bincludes?\b|included|deliverables/],
  ["tools", /البرنامج|البرامج|برامج|\bsoftware\b|\btools?\b|made with/],
  ["license", /الترخيص|ترخيص|رخصه|حقوق الاستخدام|\blicen[cs]e\b|\busage\b/],
];

/** Which service field a key names, if any. */
export function fieldOf(key: string): ServiceField | null {
  const k = foldKey(key);
  for (const [field, re] of FIELD_KEYS) if (re.test(k)) return field;
  return null;
}

const DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9", "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9" };
const latinDigits = (s: string) => s.replace(/[٠-٩۰-۹]/g, (d) => DIGITS[d] ?? d);

/** The first whole number in a value ("٣ أيام" → 3, "2-3 days" → 3: the longer end). */
export function firstNumber(value: string): number | null {
  const s = latinDigits(value);
  const range = s.match(/(\d+)\s*[-–—إلى|to]+\s*(\d+)/);
  if (range) return Math.max(Number(range[1]), Number(range[2]));
  const m = s.match(/\d+/);
  return m ? Number(m[0]) : null;
}

const WORD_NUMBERS: [RegExp, number][] = [
  [/يومين|two days|2 days/, 2],
  [/يوم واحد|^يوم$|one day|a day/, 1],
  [/اسبوعين|two weeks/, 14],
  [/اسبوع|a week|one week/, 7],
  [/شهر|a month|one month/, 30],
];

/** Days from "٣ أيام", "48 ساعة", "أسبوعين", "5 business days". */
export function daysOf(value: string): number | null {
  const v = foldKey(value);
  const n = firstNumber(value);
  if (n !== null) {
    if (/ساعه|ساعات|hours?|hrs?/.test(v)) return Math.max(1, Math.ceil(n / 24));
    if (/اسابيع|اسبوع|weeks?/.test(v)) return n * 7;
    if (/شهور|شهر|months?/.test(v)) return n * 30;
    return n;
  }
  for (const [re, d] of WORD_NUMBERS) if (re.test(v)) return d;
  return null;
}

const UNLIMITED = /غير محدود|مفتوح|بلا حدود|لا نهائي|unlimited|endless/;

/** Splits a list the way people type one: commas (Arabic too), slashes, "و", "+", new lines. */
export function splitList(value: string): string[] {
  return value
    .split(/\s*(?:[،,;؛|\n/+•·]|\s-\s|\sو\s|\sand\s)\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 60);
}

const EXT = /^\.?([a-z][a-z0-9]{1,6})$/i;

/** "AI, PDF و PNG" → ["AI", "PDF", "PNG"]; words that aren't extensions stay as written. */
export function formatsOf(value: string): string[] {
  const out: string[] = [];
  for (const part of splitList(value)) {
    for (const token of part.split(/\s+/)) {
      const m = token.match(EXT);
      if (m) {
        const ext = m[1].toUpperCase();
        if (!out.includes(ext)) out.push(ext);
      }
    }
    if (!part.split(/\s+/).some((t) => EXT.test(t)) && !out.includes(part)) out.push(part);
  }
  return out.slice(0, 10);
}

/** The service profile of a product's details. */
export function readService(attributes: ProductAttribute[]): ServiceProfile {
  const p: ServiceProfile = { delivery: null, revisions: null, concepts: null, formats: [], includes: [], tools: [], license: null, rest: [], isService: false };
  for (const a of attributes) {
    const value = a.value.trim();
    const field = value ? fieldOf(a.key) : null;
    if (!field) {
      if (value) p.rest.push(a);
      continue;
    }
    switch (field) {
      case "delivery":
        if (!p.delivery) p.delivery = { label: value, count: daysOf(value) };
        break;
      case "revisions":
        if (!p.revisions) {
          const unlimited = UNLIMITED.test(foldKey(value));
          p.revisions = { label: value, count: unlimited ? null : firstNumber(value), unlimited };
        }
        break;
      case "concepts":
        if (!p.concepts) p.concepts = { label: value, count: firstNumber(value) };
        break;
      case "formats":
        p.formats = [...p.formats, ...formatsOf(value).filter((f) => !p.formats.includes(f))];
        break;
      case "includes":
        p.includes = [...p.includes, ...splitList(value)];
        break;
      case "tools":
        p.tools = [...p.tools, ...splitList(value)];
        break;
      case "license":
        if (!p.license) p.license = value;
        break;
    }
  }
  p.isService = Boolean(p.delivery || p.revisions || p.concepts);
  return p;
}

/** How many of the comparable facts a product has (for picking packages to compare). */
export function factCount(p: ServiceProfile) {
  return [p.delivery, p.revisions, p.concepts, p.license].filter(Boolean).length + (p.formats.length ? 1 : 0) + (p.includes.length ? 1 : 0) + p.rest.length;
}
