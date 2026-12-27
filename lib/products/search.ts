import type { Prisma } from "@prisma/client";

/** What a shopper's search matches: the name, the brand, or the product's own
 *  code (SKU / part number) — typed with or without its spaces and dashes. */
export function productSearchWhere(term: string): Prisma.ProductWhereInput[] {
  const has = (value: string) => ({ contains: value, mode: "insensitive" as const });
  const code = term.replace(/[\s-]+/g, "");
  return [{ name: has(term) }, { brand: has(term) }, { sku: has(term) }, ...(code !== term && code.length >= 4 ? [{ sku: has(code) }] : [])];
}
