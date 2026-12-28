import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { policyPath, readStoredPolicies, visiblePolicyTypes } from "@/lib/store-policies";
import { absoluteUrl, isPlaceholderImage, storeBaseUrl, storeSlugFromHost } from "@/lib/seo/store-seo";
import { REAL_CATEGORIES, REAL_PRODUCTS } from "@/lib/demo-data/where";
import { storeIndexBlock } from "@/lib/seo/indexing";
import { SITE_URL } from "@/lib/seo/site";
import { getPublishedStories } from "@/lib/sharks/public";
import { THEME_CATALOG } from "@/lib/themes-catalog/catalog";

/**
 * A store's own sitemap: home, listings, every real active product and its
 * category — never the onboarding sample catalog. Empty while the store may
 * not be indexed (`storeIndexBlock`: off, closed, or nothing real to sell).
 */
async function storeSitemap(slug: string): Promise<MetadataRoute.Sitemap> {
  const store = await prisma.store
    .findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        customDomain: true,
        customDomainStatus: true,
        subscriptionStatus: true,
        settings: { select: { isIndexed: true, updatedAt: true, policies: true } },
      },
    })
    .catch(() => null);
  if (!store || store.settings?.isIndexed === false) return [];

  const base = storeBaseUrl(store);
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { storeId: store.id, isActive: true, ...REAL_PRODUCTS },
      select: { slug: true, updatedAt: true, image: true, images: true },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    }),
    prisma.category.findMany({
      where: { storeId: store.id, ...REAL_CATEGORIES, products: { some: { isActive: true, ...REAL_PRODUCTS } } },
      select: { slug: true, createdAt: true },
    }),
  ]);
  const block = storeIndexBlock({
    isIndexed: store.settings?.isIndexed,
    subscriptionStatus: store.subscriptionStatus,
    realProducts: products.length,
  });
  if (block) return [];

  const lastProductUpdate = products[0]?.updatedAt ?? store.settings?.updatedAt ?? new Date();

  return [
    { url: base, lastModified: lastProductUpdate, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, lastModified: lastProductUpdate, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/categories`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.4 },
    ...visiblePolicyTypes(readStoredPolicies(store.settings?.policies)).map((type) => ({
      url: `${base}${policyPath(type)}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...categories.map((c) => ({
      url: `${base}/categories/${c.slug}`,
      lastModified: c.createdAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: [p.image, ...p.images]
        .filter((src) => !isPlaceholderImage(src))
        .slice(0, 5)
        .map((src) => absoluteUrl(src, base)!)
        .filter(Boolean),
    })),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  const storeSlug = await storeSlugFromHost(h.get("x-forwarded-host") ?? h.get("host"));
  // A store host (even one whose store is gone) never serves the platform's pages.
  if (storeSlug) return storeSitemap(storeSlug);

  const [posts, categories, stories] = await Promise.all([
    prisma.blogPost.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, updatedAt: true, coverImage: true },
      orderBy: { publishedAt: "desc" },
    }),
    prisma.blogCategory.findMany({ where: { posts: { some: { status: "PUBLISHED" } } }, select: { slug: true } }),
    getPublishedStories(),
  ]);

  // `lastModified` only where we know it: a date that moves on every request
  // teaches Google to ignore all of them. /login and /register are left out on
  // purpose, they redirect to the app host.
  const page = (path: string, priority: number) => ({ url: `${SITE_URL}${path}`, priority });

  return [
    page("", 1),
    page("/online-store", 0.9),
    page("/pos-system", 0.9),
    page("/pricing", 0.9),
    page("/themes", 0.9),
    page("/compare/shopify", 0.8),
    ...THEME_CATALOG.map((t) => ({ ...page(`/themes/${t.id}`, 0.7), images: [`${SITE_URL}/themes/${t.id}-desktop.webp`] })),
    { ...page("/blog", 0.8), ...(posts.length && { lastModified: new Date(Math.max(...posts.map((p) => p.updatedAt.getTime()))) }) },
    ...categories.map((c) => page(`/blog?category=${encodeURIComponent(c.slug)}`, 0.5)),
    ...posts.map((post) => ({
      ...page(`/blog/${post.slug}`, 0.7),
      lastModified: post.updatedAt,
      ...(post.coverImage && { images: [absoluteUrl(post.coverImage, SITE_URL)!.replace(/&/g, "&amp;")] }),
    })),
    page("/sharks", 0.6),
    ...stories.map((s) => page(`/sharks/${s.slug}`, 0.5)),
    page("/about", 0.6),
    page("/contact-us", 0.6),
    page("/privacy-policy", 0.2),
    page("/refund-policy", 0.2),
    page("/terms", 0.2),
  ];
}
