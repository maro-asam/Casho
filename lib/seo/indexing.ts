import { SubscriptionStatus, type Prisma } from "@prisma/client";
import { DEMO_SKU_PREFIX } from "@/lib/demo-data/kits";
import { REAL_PRODUCTS } from "@/lib/demo-data/where";
import { isStorefrontOpen } from "@/lib/subscriptions";

// Which stores search engines may index. One rule for the page meta (store
// layout), the store's own sitemap, and the platform's list of store sitemaps
// (casho.store robots.txt + /stores-sitemap.xml) — keep the three in step.

/** Why a store must stay out of search results: the merchant turned it off, the storefront is closed, or it sells nothing real yet. */
export type IndexBlock = "off" | "closed" | "no-products";

export function storeIndexBlock(store: {
  isIndexed?: boolean | null;
  subscriptionStatus: SubscriptionStatus;
  /** Active products that aren't the onboarding sample catalog. */
  realProducts: number;
}): IndexBlock | null {
  if (store.isIndexed === false) return "off";
  if (!isStorefrontOpen(store.subscriptionStatus)) return "closed";
  if (store.realProducts < 1) return "no-products";
  return null;
}

const OPEN_STATUSES = Object.values(SubscriptionStatus).filter(isStorefrontOpen);

/** `storeIndexBlock(...) === null`, as a query. */
export const INDEXABLE_STORES: Prisma.StoreWhereInput = {
  subscriptionStatus: { in: OPEN_STATUSES },
  OR: [{ settings: { is: null } }, { settings: { is: { isIndexed: true } } }],
  products: { some: { isActive: true, ...REAL_PRODUCTS } },
};

/** An onboarding sample product: the same catalog sits in many stores, so it never goes to search engines. */
export const isSampleProduct = (sku: string | null | undefined) => !!sku && sku.startsWith(DEMO_SKU_PREFIX);

/**
 * The home page's title when the merchant hasn't written one: the store's name
 * with what it sells — "Dona | Hoodies، Jackets" — kept within `max` characters
 * (what Google shows). A bare name tells a search engine nothing.
 */
export function defaultStoreTitle(name: string, items: readonly string[], sep: string, max = 60): string {
  const self = name.trim().toLowerCase();
  const picked: string[] = [];
  for (const raw of items) {
    const item = raw.replace(/\s+/g, " ").trim();
    if (!item || item.toLowerCase() === self || picked.includes(item)) continue;
    if (`${name} | ${[...picked, item].join(sep)}`.length > max) break;
    picked.push(item);
  }
  return picked.length ? `${name} | ${picked.join(sep)}` : name;
}
