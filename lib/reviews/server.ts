// DB side of customer reviews (rules in ./rules.ts): the submit rate limit,
// the order a reviewer's phone matches, and the merchant's bell notice.

import type { Prisma } from "@prisma/client";

import { phoneVariants } from "@/lib/fraud/phone";
import { createNotification } from "@/lib/notifications/in-app";
import { prisma } from "@/lib/prisma";
import { REVIEW_LIMITS, REVIEW_RATE_LIMITS } from "./rules";

const since = (windowMs: number) => ({ gte: new Date(Date.now() - windowMs) });

/** Why a store won't take this review right now, or null. */
export async function reviewSubmitBlock(input: { storeId: string; ipAddress: string | null }): Promise<"rate" | "full" | null> {
  const { storeId, ipAddress } = input;
  const [pending, perStore, global] = await Promise.all([
    prisma.productReview.count({ where: { storeId, status: "PENDING" } }),
    ipAddress
      ? prisma.productReview.count({
          where: { storeId, ipAddress, source: "CUSTOMER", createdAt: since(REVIEW_RATE_LIMITS.ipPerStore.windowMs) },
        })
      : 0,
    ipAddress
      ? prisma.productReview.count({ where: { ipAddress, source: "CUSTOMER", createdAt: since(REVIEW_RATE_LIMITS.ipGlobal.windowMs) } })
      : 0,
  ]);
  if (perStore >= REVIEW_RATE_LIMITS.ipPerStore.max || global >= REVIEW_RATE_LIMITS.ipGlobal.max) return "rate";
  if (pending >= REVIEW_LIMITS.pendingPerStore) return "full";
  return null;
}

/** The newest real (non-canceled, non-POS) order of this store, placed with this phone, that has the product. */
export async function findReviewerOrder(input: { storeId: string; productId: string; phone: string | null }) {
  if (!input.phone) return null;
  return prisma.order.findFirst({
    where: {
      storeId: input.storeId,
      status: { not: "CANCELED" },
      source: { not: "POS" },
      phone: { in: phoneVariants(input.phone) },
      items: { some: { productId: input.productId } },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, fullName: true, createdAt: true },
  });
}

/** One order match per review row, for the dashboard (only rows that carry a phone). */
export async function findReviewerOrders(storeId: string, rows: { id: string; productId: string; customerPhone: string | null }[]) {
  const withPhone = rows.filter((r) => r.customerPhone);
  const found = await Promise.all(
    withPhone.map(async (r) => [r.id, await findReviewerOrder({ storeId, productId: r.productId, phone: r.customerPhone })] as const),
  );
  return new Map(found.filter(([, order]) => order !== null) as [string, NonNullable<Awaited<ReturnType<typeof findReviewerOrder>>>][]);
}

/**
 * The merchant's bell: one unread "reviews waiting" notice at a time, so a
 * busy day doesn't flood it. Never throws (createNotification swallows errors).
 */
export async function notifyReviewSubmitted(input: { storeId: string; productName: string; customerName: string; rating: number }) {
  const unread = await prisma.notification
    .findFirst({ where: { storeId: input.storeId, type: "REVIEW_SUBMITTED", readAt: null }, select: { id: true } })
    .catch(() => null);
  if (unread) return;
  await createNotification({
    storeId: input.storeId,
    type: "REVIEW_SUBMITTED",
    title: "تقييم جديد مستني موافقتك",
    message: `${input.customerName} قيّم ${input.productName} بـ ${input.rating} من ٥. مش هيظهر في المتجر غير لما توافق عليه.`,
    href: "/reviews?status=pending",
    data: { productName: input.productName, rating: input.rating } satisfies Prisma.InputJsonValue,
  });
}
