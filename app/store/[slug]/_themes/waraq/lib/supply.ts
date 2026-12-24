// Casho Waraq's «جهّز طلبك» list (home section `showSupplyList`): one thing
// from each of the store's categories, ready to tick and add to the cart in
// one go — a school list in a stationery shop, a starter kit anywhere else.
// Pure, tested in supply.test.ts. Built only from products the page already
// loaded; nothing is invented.

import type { ProductCardData } from "../../types";

export const SUPPLY_MIN = 3;
export const SUPPLY_MAX = 8;

/** Can go straight into the cart from a list: in stock, nothing to choose. */
export const listable = (p: Pick<ProductCardData, "stock" | "hasOptions">) => p.stock > 0 && !p.hasOptions;

/**
 * The list: walking the products in the order given (the page passes best
 * sellers first, then featured, then the newest), the first listable product
 * of each category, up to `max`. A product with no category counts as its own.
 * Fewer than `SUPPLY_MIN` → an empty list (the section shows nothing).
 */
export function supplyList(products: readonly ProductCardData[], max = SUPPLY_MAX): ProductCardData[] {
  const seen = new Set<string>();
  const ids = new Set<string>();
  const out: ProductCardData[] = [];
  for (const p of products) {
    if (out.length >= max) break;
    if (ids.has(p.id) || !listable(p)) continue;
    const group = p.categoryName?.trim() || `#${p.id}`;
    if (seen.has(group)) continue;
    seen.add(group);
    ids.add(p.id);
    out.push(p);
  }
  return out.length >= SUPPLY_MIN ? out : [];
}

/** Total of the ticked items (store currency, whole units). */
export function supplyTotal(items: readonly Pick<ProductCardData, "id" | "price">[], ticked: ReadonlySet<string>): number {
  return items.reduce((sum, p) => (ticked.has(p.id) ? sum + p.price : sum), 0);
}
