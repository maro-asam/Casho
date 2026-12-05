import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ROBOTS_STORE_SITEMAPS, indexableStoreSitemaps, storeBaseUrl, storeSlugFromHost } from "@/lib/seo/store-seo";

const BASE_URL = process.env.APP_URL || "https://casho.store";

/** Host-aware: the platform gets its own rules; each store (subdomain / custom domain) gets its own. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const slug = await storeSlugFromHost(h.get("x-forwarded-host") ?? h.get("host"));

  if (slug) {
    const store = await prisma.store
      .findUnique({
        where: { slug },
        select: { slug: true, customDomain: true, customDomainStatus: true, settings: { select: { isIndexed: true } } },
      })
      .catch(() => null);
    if (store) {
      const base = storeBaseUrl(store);
      if (store.settings?.isIndexed === false) return { rules: [{ userAgent: "*", disallow: "/" }] };
      return {
        rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/order/", "/store/", "/api/", "/*?*sort=", "/*?*coupon="] }],
        sitemap: `${base}/sitemap.xml`,
        host: base,
      };
    }
    // A store that's gone: its pages answer 404, nothing to point at.
    return { rules: [{ userAgent: "*", allow: "/" }] };
  }

  // Every store is its own host, and a search engine only reads a store's
  // robots.txt once it already knows the store exists. Listing their sitemaps
  // here is how a new store gets found (a robots.txt sitemap may sit on any host).
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard/", "/admin/", "/api/", "/store/"] }],
    sitemap: [`${BASE_URL}/sitemap.xml`, `${BASE_URL}/stores-sitemap.xml`, ...(await indexableStoreSitemaps(ROBOTS_STORE_SITEMAPS))],
  };
}
