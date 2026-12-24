// What a storefront theme (Casho Waraq) reads from a product's own «خصائص مخصصة» to treat it as a
// book: author, publisher, pages, cover, edition, year, ISBN, language,
// translator and age. Pure (no DB, no hooks), tested in books.test.ts.
//
// A product is a book only when its details say so: an author, a publisher or
// an ISBN. Anything else (a notebook, a pen, a mug) stays a plain product, so
// the theme fits any store. Nothing here invents a fact the merchant didn't
// write.

import type { ProductAttribute } from "@/lib/products/attributes";

export type BookFactKey = "author" | "translator" | "publisher" | "pages" | "cover" | "edition" | "year" | "language" | "isbn" | "age";

export type BookFact = { key: BookFactKey; value: string };

export type BookFacts = {
  /** The details say it's a book (an author, a publisher or an ISBN). */
  isBook: boolean;
  author: string | null;
  /** Every fact found, in reading order. */
  facts: BookFact[];
  /** The attribute keys these facts came from, so the details list can skip them. */
  usedKeys: string[];
};

/** Keys normalized: lower case, no tashkeel / tatweel, alef and taa marbuta
 *  folded, spaces and punctuation collapsed. */
export function normKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/^ال(?=\S)/, "");
}

// Normalized keys (see normKey: "ال" at the start is dropped, ة → ه).
const KEYS: Record<BookFactKey, readonly string[]> = {
  author: ["مولف", "كاتب", "تاليف", "اسم المولف", "اسم الكاتب", "author", "writer", "by"],
  translator: ["مترجم", "ترجمه", "translator", "translated by"],
  publisher: ["ناشر", "دار النشر", "دار نشر", "نشر", "publisher", "publishing house"],
  pages: ["عدد الصفحات", "صفحات", "عدد صفحات", "pages", "page count", "number of pages"],
  cover: ["غلاف", "نوع الغلاف", "تجليد", "cover", "binding", "format"],
  edition: ["طبعه", "رقم الطبعه", "edition"],
  year: ["سنه النشر", "سنه الطبع", "تاريخ النشر", "year", "publication year", "published"],
  language: ["لغه", "لغه الكتاب", "language"],
  isbn: ["isbn", "ردمك", "رقم isbn", "isbn 13", "isbn 10"],
  age: ["سن", "سن المناسب", "فئه العمريه", "عمر", "age", "ages", "age range"],
};

const ORDER: BookFactKey[] = ["author", "translator", "publisher", "pages", "cover", "edition", "year", "language", "isbn", "age"];

const lookup = new Map<string, BookFactKey>();
for (const k of ORDER) for (const alias of KEYS[k]) lookup.set(normKey(alias), k);

/** Which book fact an attribute key names, or null. */
export function bookFactKey(key: string): BookFactKey | null {
  return lookup.get(normKey(key)) ?? null;
}

const MAX = 120;

/** The book facts in a product's details. The first row of each fact wins. */
export function readBookFacts(attributes: readonly ProductAttribute[] | null | undefined): BookFacts {
  const found = new Map<BookFactKey, { value: string; key: string }>();
  for (const a of attributes ?? []) {
    const fact = bookFactKey(a.key);
    const value = a.value?.trim();
    if (!fact || !value || found.has(fact)) continue;
    found.set(fact, { value: value.slice(0, MAX), key: a.key });
  }
  const facts = ORDER.filter((k) => found.has(k)).map((k) => ({ key: k, value: found.get(k)!.value }));
  return {
    isBook: found.has("author") || found.has("publisher") || found.has("isbn"),
    author: found.get("author")?.value ?? null,
    facts,
    usedKeys: [...found.values()].map((f) => f.key),
  };
}
