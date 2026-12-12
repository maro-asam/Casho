/**
 * Opens a Kashier payment page for a balance top-up on Casho's account. Shared
 * by the balance page and "pay for a branch" (which links the top-up to the
 * branch, so the branch is paid from the balance once Kashier confirms). The
 * balance is credited by the Kashier callbacks / cron, never here.
 */
import { TopupMethod, TopupRequestStatus } from "@prisma/client";

import { readMainVisit, recordServerEvent } from "@/lib/analytics/server-events";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { createKashierSession, getKashierConfig } from "@/lib/kashier";
import { dashboardCallbackBase } from "@/lib/payments/callback-base";
import { KASHIER_SESSION_TTL_MINUTES } from "@/lib/payments/kashier-topup";
import { prisma } from "@/lib/prisma";

const MAX_OPEN_KASHIER_TOPUPS = 5;
/** The smallest top-up Casho takes (10 EGP). */
export const MIN_TOPUP_PIASTERS = 1000;

export class KashierStartError extends Error {}

/** Analytics Center: a merchant started paying Casho (the payment itself is verified from the ledger). */
export async function recordPaymentInitiated(storeId: string, topupRequestId: string, amount: number, method: TopupMethod) {
  await recordServerEvent({
    name: "payment_initiated",
    scope: "APP",
    dedupeKey: `payment_initiated_${topupRequestId}`,
    refId: storeId,
    value: amount,
    props: { method: method.toLowerCase() },
    visit: await readMainVisit(),
  });
}

/**
 * Creates the PENDING top-up and its Kashier session; returns the page to send
 * the merchant to. Throws KashierStartError with a message for the merchant.
 */
export async function startKashierTopup(input: { storeId: string; amount: number; branchId?: string; description?: string }): Promise<string> {
  const config = getKashierConfig();
  if (!config) throw new KashierStartError("الدفع الأونلاين مش متاح دلوقتي — استخدم التحويل اليدوي.");

  const store = await prisma.store.findUnique({ where: { id: input.storeId }, select: { id: true, user: { select: { email: true } } } });
  if (!store) throw new KashierStartError("المتجر غير موجود");

  const open = await prisma.topupRequest.count({
    where: {
      storeId: input.storeId,
      method: TopupMethod.KASHIER,
      status: TopupRequestStatus.PENDING,
      createdAt: { gte: new Date(Date.now() - KASHIER_SESSION_TTL_MINUTES * 60_000) },
    },
  });
  if (open >= MAX_OPEN_KASHIER_TOPUPS) throw new KashierStartError("عندك محاولات دفع كتير مفتوحة. استنى شوية وجرّب تاني.");

  const topupRequest = await prisma.topupRequest.create({
    data: {
      storeId: input.storeId,
      amount: input.amount,
      method: TopupMethod.KASHIER,
      status: TopupRequestStatus.PENDING,
      branchId: input.branchId ?? null,
    },
    select: { id: true },
  });
  await recordPaymentInitiated(input.storeId, topupRequest.id, input.amount, TopupMethod.KASHIER);

  try {
    const callback = `${dashboardCallbackBase()}/api/payments/kashier/topup/${topupRequest.id}`;
    const session = await createKashierSession(config, {
      orderId: topupRequest.id,
      amountPiasters: input.amount,
      merchantRedirect: callback,
      serverWebhook: callback,
      display: (await loadDashboardLocale()) === "en" ? "en" : "ar",
      customer: { email: store.user.email, reference: store.id },
      description: input.description ?? "Casho balance top-up",
      metaData: { storeId: store.id, type: input.branchId ? "branch" : "topup" },
      ttlMinutes: KASHIER_SESSION_TTL_MINUTES,
    });
    await prisma.topupRequest.update({ where: { id: topupRequest.id }, data: { checkoutId: session.id } });
    return session.url;
  } catch (error) {
    // Nothing was paid: close it so it doesn't wait in the admin's list.
    await prisma.topupRequest.updateMany({
      where: { id: topupRequest.id, status: TopupRequestStatus.PENDING },
      data: { status: TopupRequestStatus.REJECTED, note: "صفحة دفع Kashier ما اتفتحتش" },
    });
    throw error;
  }
}
