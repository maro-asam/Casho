import { cache } from "react";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { isStudioPreview, withStudioDraft } from "@/lib/studio/storefront-draft";
import { activePause, type StorePause } from "@/lib/store/pause";
import { isStorefrontOpen } from "@/lib/subscriptions";
import { BANNER_DEFAULT_CTA, BANNER_LINK_SELECT, liveBannerWhere, resolveBannerLink } from "@/lib/banners/banner-link";
import type { ThemeCustomization } from "@/types/store-theme.types";
import type { BannerData, FinderData, ProductCardData } from "../_themes/types";
import { stockOf } from "@/lib/products/digital";
import { readProductAttributes } from "@/lib/products/attributes";
import { fitFacets, fitsRide, readFitment, type Ride } from "@/lib/products/fitment";
import { PUBLISHED_REVIEW } from "@/lib/reviews/rules";
import { manualTransferDetail, needsPaymentProof, proofRules, type ProofRules } from "@/lib/payments/manual-proof";
import { st, storeIntlLocale } from "@/lib/i18n/storefront";

// ─────────────────────────────────────────────────────────────────────────────
//  Storefront data helpers
//  Pages load data with these and hand plain view-models to the active theme.
// ─────────────────────────────────────────────────────────────────────────────

/** Everything a product card needs — use it in every listing query. */
export const PRODUCT_CARD_SELECT = {
  id: true,
  name: true,
  slug: true,
  price: true,
  compareAtPrice: true,
  image: true,
  images: true,
  brand: true,
  createdAt: true,
  isFeatured: true,
  stock: true,
  isDigital: true,
  sizes: true,
  colors: true,
  attributes: true,
  category: { select: { name: true, slug: true } },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof PRODUCT_CARD_SELECT }>;

const BANNER_SELECT = {
  id: true,
  title: true,
  subtitle: true,
  ctaLabel: true,
  image: true,
  mobileImage: true,
  ...BANNER_LINK_SELECT,
} satisfies Prisma.BannerSelect;

/** Nested `banners` query for a store: live now (visible + inside its
 *  schedule), in the merchant's order. */
export function liveBannersQuery(take?: number) {
  return {
    where: liveBannerWhere(),
    orderBy: [{ position: "asc" }, { createdAt: "desc" }, { id: "asc" }],
    ...(take && { take }),
    select: BANNER_SELECT,
  } satisfies Prisma.Store$bannersArgs;
}

type BannerRow = Prisma.BannerGetPayload<{ select: typeof BANNER_SELECT }>;

/** Banner rows → theme view-models with their click destination resolved. */
export function toBannerData(rows: BannerRow[], whatsapp: string | null | undefined): BannerData[] {
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    image: b.image,
    mobileImage: b.mobileImage,
    // The saved default ("تسوق الآن") follows the store language; the merchant's own text passes through.
    cta: st(b.ctaLabel || BANNER_DEFAULT_CTA),
    link: resolveBannerLink(b, { whatsapp }),
  }));
}

/** Average rating + count for a set of products, in one query. */
async function getRatings(productIds: string[]) {
  if (productIds.length === 0) return new Map<string, { average: number; count: number }>();
  const rows = await prisma.productReview.groupBy({
    by: ["productId"],
    where: { productId: { in: productIds }, ...PUBLISHED_REVIEW },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return new Map(
    rows.map((r) => [r.productId, { average: r._avg.rating ?? 0, count: r._count._all }]),
  );
}

const NEW_FOR_MS = 30 * 24 * 60 * 60 * 1000;

/** Map product rows to card view-models (with ratings attached). */
export async function toProductCards(rows: CardRow[]): Promise<ProductCardData[]> {
  const ratings = await getRatings(rows.map((r) => r.id));
  const now = Date.now();
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    image: p.image,
    isFeatured: p.isFeatured,
    stock: stockOf(p),
    hasOptions: p.sizes.length > 0 || p.colors.length > 0,
    categoryName: p.category?.name ?? null,
    rating: ratings.get(p.id) ?? null,
    hoverImage: p.images.find((src) => src && src !== p.image) ?? null,
    sizes: p.sizes,
    colors: p.colors,
    brand: p.brand,
    isNew: now - p.createdAt.getTime() < NEW_FOR_MS,
    attributes: readProductAttributes(p.attributes),
    isDigital: p.isDigital,
  }));
}

/** Theme id the store renders with (themeConfig wins over the legacy column). */
export const getStoreThemeId = cache(async (slug: string) => {
  const row = await prisma.storeSettings.findFirst({
    where: { store: { slug } },
    select: { storeId: true, themeId: true, themeConfig: true },
  });
  const settings = row && (await withStudioDraft(row.storeId, row));
  const config = settings?.themeConfig as ThemeCustomization | null;
  return config?.presetId ?? settings?.themeId ?? "default";
});

/**
 * Why the storefront is closed, or null when it's open. `pause` is set when
 * the merchant paused it (the closed page shows their message / countdown);
 * a lapsed subscription closes it with the generic page.
 */
/**
 * Manual transfers: where the shopper sends the money, per method (only methods
 * the merchant filled in), and what the merchant requires with it.
 */
export async function getManualTransferDetails(
  storeId: string,
  methods: string[],
): Promise<{ details: Record<string, string>; rules: ProofRules }> {
  const settings = await prisma.storePaymentSettings.findUnique({
    where: { storeId },
    select: {
      manualPaymentDetails: true,
      vodafoneCashNumber: true,
      instapayAddress: true,
      bankTransferDetails: true,
      requireTransferPayer: true,
      requireTransferScreenshot: true,
    },
  });
  const details: Record<string, string> = {};
  for (const method of methods) {
    if (!needsPaymentProof(method, settings)) continue;
    const detail = manualTransferDetail(method, settings);
    if (detail) details[method] = detail;
  }
  return { details, rules: proofRules(settings) };
}

export const getStorefrontClosure = cache(async (storeId: string): Promise<{ pause: StorePause | null } | null> => {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      subscriptionStatus: true,
      settings: { select: { pausedUntil: true, pauseMessage: true, pauseCountdown: true } },
    },
  });
  if (!store || !isStorefrontOpen(store.subscriptionStatus)) return { pause: null };
  const pause = activePause(store.settings);
  if (!pause || (await isStudioPreview(storeId))) return null;
  return { pause };
});

/** Categories with active-product counts — shared by header, footer and pages. */
export const getStoreCategoryLinks = cache(async (storeId: string) => {
  const [categories, cheapest] = await Promise.all([
    prisma.category.findMany({
      where: { storeId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        image: true,
        _count: { select: { products: { where: { isActive: true } } } },
      },
    }),
    // "From X" on category cards (top-up packages, price-led shelves).
    prisma.product.groupBy({ by: ["categoryId"], where: { storeId, isActive: true }, _min: { price: true } }),
  ]);
  const fromPrice = new Map(cheapest.map((row) => [row.categoryId, row._min.price]));
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    image: c.image,
    productCount: c._count.products,
    fromPrice: fromPrice.get(c.id) ?? null,
  }));
});

/** Brands, sizes and colors used by a store's active products (filter facets). */
export async function getStoreFacets(storeId: string) {
  const rows = await prisma.product.findMany({
    where: { storeId, isActive: true },
    select: { brand: true, sizes: true, colors: true },
    take: 2000,
  });
  const brands = new Set<string>();
  const sizes = new Set<string>();
  const colors = new Set<string>();
  for (const r of rows) {
    if (r.brand?.trim()) brands.add(r.brand.trim());
    r.sizes.forEach((v) => v.trim() && sizes.add(v.trim()));
    r.colors.forEach((v) => v.trim() && colors.add(v.trim()));
  }
  const sort = (set: Set<string>) => [...set].sort((a, b) => a.localeCompare(b, storeIntlLocale()));
  return { brands: sort(brands), sizes: [...sizes], colors: sort(colors) };
}

/** Each active product's brand and what it fits, read once per request. */
const getFitmentRows = cache(async (storeId: string) => {
  const rows = await prisma.product.findMany({
    where: { storeId, isActive: true },
    select: { id: true, brand: true, attributes: true },
    take: 5000,
  });
  return rows.map((r) => ({ id: r.id, brand: r.brand?.trim() || null, fitment: readFitment(readProductAttributes(r.attributes)) }));
});

/** The model finder's lists and the store's brands with their product counts
 *  (themes that set `usesFitment`). */
export async function getStoreFinder(storeId: string): Promise<FinderData> {
  const rows = await getFitmentRows(storeId);
  const brands = new Map<string, number>();
  for (const r of rows) if (r.brand) brands.set(r.brand, (brands.get(r.brand) ?? 0) + 1);
  return {
    facets: fitFacets(rows.flatMap((r) => r.fitment.fits), new Date().getFullYear(), storeIntlLocale()),
    brands: [...brands].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  };
}

/** Products that fit what the shopper has (those that fit everything included). */
export async function getFittingIds(storeId: string, ride: Ride): Promise<string[]> {
  return (await getFitmentRows(storeId)).filter((r) => fitsRide(r.fitment, ride)).map((r) => r.id);
}
