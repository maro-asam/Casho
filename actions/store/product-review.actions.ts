"use server";

import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";
import { validateCustomerReview, type CustomerReviewInput, type ReviewField } from "@/lib/reviews/rules";
import { notifyReviewSubmitted, reviewSubmitBlock } from "@/lib/reviews/server";
import { isStorefrontOpen } from "@/lib/subscriptions";

export type SubmitReviewResult = { ok: true } | { ok: false; message: string; field?: ReviewField };

/**
 * Storefront: a shopper's review of a product, no login. Saved as PENDING —
 * it shows on the store only after the merchant approves it. Public, so every
 * check runs here: the store takes reviews, the product is live, a hidden
 * honeypot field is empty, and the sender isn't flooding the store.
 */
export async function SubmitProductReviewAction(
  storeSlug: string,
  productId: string,
  input: CustomerReviewInput & { website?: string },
): Promise<SubmitReviewResult> {
  if (typeof storeSlug !== "string" || typeof productId !== "string" || !input || typeof input !== "object") {
    return { ok: false, message: "البيانات غير صحيحة" };
  }

  const store = await prisma.store.findUnique({
    where: { slug: storeSlug },
    select: { id: true, subscriptionStatus: true, settings: { select: { customerReviews: true } } },
  });
  if (!store || !isStorefrontOpen(store.subscriptionStatus) || !store.settings?.customerReviews) {
    return { ok: false, message: "المتجر مش بيستقبل تقييمات دلوقتي." };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, storeId: store.id, isActive: true },
    select: { id: true, name: true },
  });
  if (!product) return { ok: false, message: "المنتج مش موجود." };

  const parsed = validateCustomerReview(input);
  if (!parsed.ok) return { ok: false, field: parsed.field, message: parsed.message };

  // Bots fill every field; people never see this one. Look like success so they don't learn.
  if (typeof input.website === "string" && input.website.trim()) return { ok: true };

  const h = await headers();
  const ipAddress = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || null;

  const block = await reviewSubmitBlock({ storeId: store.id, ipAddress });
  if (block === "rate") return { ok: false, message: "بعت تقييمات كتير في وقت قصير. استنى شوية وجرّب تاني." };
  if (block === "full") return { ok: false, message: "المتجر مش بيستقبل تقييمات دلوقتي." };

  try {
    await prisma.productReview.create({
      data: {
        ...parsed.data,
        productId: product.id,
        storeId: store.id,
        status: "PENDING",
        source: "CUSTOMER",
        ipAddress,
      },
      select: { id: true },
    });
  } catch (error) {
    console.error("SubmitProductReviewAction error:", error);
    return { ok: false, message: "مقدرناش نبعت تقييمك. جرّب تاني." };
  }

  await notifyReviewSubmitted({
    storeId: store.id,
    productName: product.name,
    customerName: parsed.data.customerName,
    rating: parsed.data.rating,
  });
  return { ok: true };
}
