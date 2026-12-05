import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { storePublicUrl, type StoreAddress } from "@/helpers/BuildStoreURL";
import { REAL_CATEGORIES, REAL_PRODUCTS } from "@/lib/demo-data/where";
import { INDEXABLE_STORES } from "@/lib/seo/indexing";

const ROOT_DOMAIN = process.env.ROOT_DOMAIN || process.env.NEXT_PUBLIC_ROOT_DOMAIN || "casho.store";
const RESERVED = new Set(["www", "app", "casho"]);

/** The store's public address: live custom domain first, platform subdomain otherwise. */
export function storeBaseUrl(store: StoreAddress) {
  return storePublicUrl(store);
}

/** Plain text for meta descriptions: no tags, collapsed spaces, cut on a word. */
export function metaText(input: string | null | undefined, max = 155) {
  const text = String(input ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[#*_>`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20))}…`;
}

export const isPlaceholderImage = (src?: string | null) => !src || src.includes("product-placeholder");

/** Absolute URL for an image path (OG / JSON-LD require absolute URLs). */
export function absoluteUrl(src: string | null | undefined, base: string) {
  if (!src) return undefined;
  if (/^https?:\/\//.test(src)) return src;
  try {
    return new URL(src, base).toString();
  } catch {
    return undefined;
  }
}

/**
 * Which store a request host belongs to — for host-level files like
 * /robots.txt and /sitemap.xml that live outside /store/[slug].
 */
export async function storeSlugFromHost(rawHost: string | null): Promise<string | null> {
  const host = (rawHost ?? "").split(":")[0].toLowerCase();
  if (!host || host === "localhost" || host === "127.0.0.1" || host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`) return null;

  for (const root of [ROOT_DOMAIN, "localhost"]) {
    if (host.endsWith(`.${root}`)) {
      const sub = host.slice(0, -(root.length + 1));
      return sub && !sub.includes(".") && !RESERVED.has(sub) ? sub : null;
    }
  }

  const bare = host.replace(/^www\./, "");
  const store = await prisma.store
    .findFirst({ where: { customDomain: { in: [host, bare, `www.${bare}`] }, customDomainStatus: "ACTIVE" }, select: { slug: true } })
    .catch(() => null);
  return store?.slug ?? null;
}

/**
 * What a store really sells, for its default title / description and the
 * indexing rule: the count of real (non-sample) active products, and up to four
 * names — its biggest categories, or its newest products when it has none.
 */
export const loadStoreSeoFacts = cache(async (storeId: string) => {
  const real = { storeId, isActive: true, ...REAL_PRODUCTS };
  const [realProducts, categories] = await Promise.all([
    prisma.product.count({ where: real }),
    prisma.category.findMany({
      where: { storeId, ...REAL_CATEGORIES, products: { some: { isActive: true, ...REAL_PRODUCTS } } },
      select: { name: true },
      orderBy: { products: { _count: "desc" } },
      take: 4,
    }),
  ]);
  let items = categories.map((c) => c.name);
  if (!items.length && realProducts > 0) {
    const products = await prisma.product.findMany({ where: real, select: { name: true }, orderBy: { createdAt: "desc" }, take: 3 });
    items = products.map((p) => p.name);
  }
  return { realProducts, items };
});

/** Robots.txt stays well under Google's 500 KiB cap; the sitemap index takes up to 50,000. */
export const ROBOTS_STORE_SITEMAPS = 2000;

/** Sitemap URLs of the stores search engines may index (`INDEXABLE_STORES`), newest first. */
export async function indexableStoreSitemaps(take = 50_000): Promise<string[]> {
  const stores = await prisma.store
    .findMany({
      where: INDEXABLE_STORES,
      select: { slug: true, customDomain: true, customDomainStatus: true },
      orderBy: { createdAt: "desc" },
      take,
    })
    .catch(() => []);
  return stores.map((s) => `${storeBaseUrl(s)}/sitemap.xml`);
}

/** <script type="application/ld+json"> payload, safe to inline. */
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
