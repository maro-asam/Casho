import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { DEMO_EMAIL_SUFFIX } from "@/lib/demo-stores/where";
import { THEME_CATALOG } from "./catalog";

const DEMO_SLUGS = THEME_CATALOG.map((t) => t.demo);

/**
 * How many open stores run each theme (the store's published preset, else
 * its theme id), for «الأكثر استخدامًا». Casho's own demo stores don't count.
 * Cached for an hour; never throws (an empty map keeps catalog order).
 */
export const loadThemeUsage = unstable_cache(
  async (): Promise<Record<string, number>> => {
    try {
      const rows = await prisma.$queryRaw<{ id: string | null; n: bigint }[]>`
        SELECT COALESCE(ss."themeConfig"->>'presetId', ss."themeId") AS id, COUNT(*)::bigint AS n
        FROM "StoreSettings" ss
        JOIN "Store" s ON s.id = ss."storeId"
        WHERE s."subscriptionStatus" IN ('ACTIVE', 'GRACE_PERIOD')
          AND NOT (s.slug = ANY(${DEMO_SLUGS}))
        GROUP BY 1`;
      return Object.fromEntries(rows.filter((r) => r.id).map((r) => [r.id as string, Number(r.n)]));
    } catch {
      return {};
    }
  },
  ["themes-catalog", "usage"],
  { revalidate: 3600 },
);

/**
 * The demo stores that are live right now (exist and their storefront is
 * open), so a theme page only links to an example that opens. Not cached here:
 * the theme pages are (10 min), and a second cache under them would hand the
 * rebuilt page the old list. Never throws.
 */
export async function loadLiveDemos(): Promise<string[]> {
  try {
    const stores = await prisma.store.findMany({
      // Demo stores live on their own accounts: a merchant who took the slug first isn't our example.
      where: { slug: { in: DEMO_SLUGS }, user: { email: { endsWith: DEMO_EMAIL_SUFFIX } }, subscriptionStatus: { in: ["ACTIVE", "GRACE_PERIOD"] } },
      select: { slug: true },
    });
    return stores.map((s) => s.slug);
  } catch {
    return [];
  }
}

/** `https://<slug>.casho.store` for a demo store. */
export function demoStoreUrl(slug: string): string {
  const root = process.env.ROOT_DOMAIN || "casho.store";
  const secure = !/^localhost|\.localhost|127\.0\.0\.1/.test(root);
  return `${secure ? "https" : "http"}://${slug}.${root}`;
}
