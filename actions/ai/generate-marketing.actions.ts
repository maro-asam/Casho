"use server";

import { requireUserId } from "@/actions/auth/require-user-id.actions";
import {
  generateMarketingContent,
  type MarketingContent,
  type MarketingResult,
} from "@/lib/ai/marketing-assistant";
import { featureFlags } from "@/lib/feature-flags";
import { prisma } from "@/lib/prisma";
import { hasFeature, FEATURE_KEYS } from "@/lib/entitlements";
import { dashboardStoreWhere } from "@/lib/store/store-guard";

export type GenerateMarketingResult =
  | { ok: true;  content: MarketingContent }
  | { ok: false; error: string };

/**
 * Server action — generates marketing content for one of the merchant's products.
 *
 * @param productId  The product to generate for. Must belong to the caller's store.
 */
export async function generateMarketingAction(
  productId: string,
): Promise<GenerateMarketingResult> {
  if (!featureFlags.aiMarketingAssistant()) {
    return { ok: false, error: "هذه الميزة غير متاحة حالياً" };
  }

  await requireUserId();

  // Fetch product + category name, verify it's in the dashboard's store
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      store: await dashboardStoreWhere("manage_products"),
    },
    select: {
      id:          true,
      name:        true,
      description: true,
      price:       true,
      storeId:     true,
      category:    { select: { name: true } },
    },
  });

  if (!product) {
    return { ok: false, error: "المنتج غير موجود أو غير مصرح لك بالوصول إليه" };
  }

  if (!(await hasFeature(product.storeId, FEATURE_KEYS.AI))) {
    return { ok: false, error: "الذكاء الاصطناعي غير متاح في باقتك الحالية. يرجى الترقية." };
  }

  const result: MarketingResult = await generateMarketingContent(
    {
      title:         product.name,
      description:   product.description,
      pricePiasters: product.price,
      categoryName:  product.category.name,
    },
    product.id,
  );

  return result;
}

/**
 * Lightweight variant — accepts raw product data directly.
 * Used right after product creation before DB round-trip is needed.
 */
export async function generateMarketingFromDataAction(input: {
  title:         string;
  description:   string | null;
  pricePiasters: number;
  categoryName:  string;
}): Promise<GenerateMarketingResult> {
  if (!featureFlags.aiMarketingAssistant()) {
    return { ok: false, error: "هذه الميزة غير متاحة حالياً" };
  }

  // Auth check — must be a logged-in merchant
  await requireUserId();

  const store = await prisma.store.findFirst({ where: await dashboardStoreWhere("manage_products"), select: { id: true } });
  if (!store) return { ok: false, error: "المتجر غير موجود" };

  if (!(await hasFeature(store.id, FEATURE_KEYS.AI))) {
    return { ok: false, error: "الذكاء الاصطناعي غير متاح في باقتك الحالية. يرجى الترقية." };
  }

  const result: MarketingResult = await generateMarketingContent({
    title:         input.title,
    description:   input.description,
    pricePiasters: input.pricePiasters,
    categoryName:  input.categoryName,
  });

  return result;
}
