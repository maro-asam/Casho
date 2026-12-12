import type { SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isStorefrontOpen } from "@/lib/subscriptions";
import { resizeImage } from "@/lib/media/resize";
import { displayHost, storePublicUrl } from "@/helpers/BuildStoreURL";
import { showcaseCategory, type ShowcaseCategory } from "./catalog";

/** What the landing renders for one example — no ids of stores or owners. */
export type ShowcaseCard = {
  id: string;
  name: string;
  category: ShowcaseCategory;
  url: string;
  host: string;
  imageUrl: string;
};

export type ShowcaseRow = {
  id: string;
  name: string;
  category: string;
  url: string;
  imageUrl: string;
  store: {
    slug: string;
    customDomain: string | null;
    customDomainStatus: string | null;
    subscriptionStatus: SubscriptionStatus;
  } | null;
};

/**
 * A published row → its card, or null when it must not show: a linked store
 * whose storefront is closed (an example that opens on "store unavailable"
 * hurts more than it helps). A linked store links to its live address.
 */
export function toShowcaseCard(row: ShowcaseRow): ShowcaseCard | null {
  if (row.store && !isStorefrontOpen(row.store.subscriptionStatus)) return null;
  const url = row.store ? storePublicUrl(row.store) : row.url;
  return {
    id: row.id,
    name: row.name,
    category: showcaseCategory(row.category),
    url,
    host: displayHost(url),
    imageUrl: resizeImage(row.imageUrl, 960),
  };
}

/** Published examples in the admin's order. Never throws — the landing must render without them. */
export async function getPublishedShowcase(): Promise<ShowcaseCard[]> {
  try {
    const rows = await prisma.showcaseSite.findMany({
      where: { published: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 48,
      select: {
        id: true,
        name: true,
        category: true,
        url: true,
        imageUrl: true,
        store: { select: { slug: true, customDomain: true, customDomainStatus: true, subscriptionStatus: true } },
      },
    });
    return rows.map(toShowcaseCard).filter((card): card is ShowcaseCard => card !== null);
  } catch (error) {
    console.error("[showcase] failed to load examples", error);
    return [];
  }
}
