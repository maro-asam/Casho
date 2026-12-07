import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { NavBadges } from "@/app/(merchant)/_components/main/dashboard-nav";

/**
 * The sidebar's live counts — each equals a tab on its page: orders = the
 * "pending" tab, reviews = "waiting for your approval".
 */
export async function countNavBadges(storeId: string): Promise<NavBadges> {
  const [pendingOrders, pendingReviews] = await Promise.all([
    prisma.order.count({ where: { storeId, status: OrderStatus.PENDING } }),
    prisma.productReview.count({ where: { storeId, status: "PENDING" } }),
  ]);
  return { "/orders": pendingOrders, "/reviews": pendingReviews };
}
