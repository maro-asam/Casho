import { headers } from "next/headers";
import { indexableStoreSitemaps, storeSlugFromHost } from "@/lib/seo/store-seo";

const BASE_URL = process.env.APP_URL || "https://casho.store";

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * casho.store/stores-sitemap.xml — one sitemap index for the whole platform:
 * casho.store's own sitemap plus every store search engines may index
 * (`INDEXABLE_STORES`). Submitted once in Search Console on the casho.store
 * Domain property (which covers every subdomain), it carries each new store to
 * Google without anyone submitting it. Store hosts don't serve it.
 */
export async function GET() {
  const h = await headers();
  if (await storeSlugFromHost(h.get("x-forwarded-host") ?? h.get("host"))) {
    return new Response("Not found", { status: 404 });
  }

  const urls = [`${BASE_URL}/sitemap.xml`, ...(await indexableStoreSitemaps())];
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <sitemap><loc>${xml(u)}</loc></sitemap>`).join("\n") +
    `\n</sitemapindex>\n`;

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
