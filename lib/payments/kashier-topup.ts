/**
 * Balance top-ups paid on Casho's Kashier account (lib/kashier.ts).
 *
 * A top-up is credited only when Kashier itself vouches for the payment: a
 * signed webhook or redirect, or Kashier's answer about the session (asked with
 * the secret key). Every path ends in `settleTopupPayment`, which credits once.
 * The hourly cron (`sweepKashierTopups`) asks about top-ups still pending, so a
 * lost webhook or a closed tab never leaves a paid top-up uncredited.
 */
import { TopupMethod, TopupRequestStatus } from "@prisma/client";

import { SESSION_UNPAID, fetchKashierSession, getKashierConfig, type KashierProof } from "@/lib/kashier";
import { settleTopupPayment } from "@/lib/payments/settle";
import { prisma } from "@/lib/prisma";

/** How long a Kashier payment page stays payable. */
export const KASHIER_SESSION_TTL_MINUTES = 60;
/** Past this, a session nobody paid is closed as unpaid. */
const ABANDONED_AFTER_MS = (KASHIER_SESSION_TTL_MINUTES + 30) * 60_000;

export type KashierTopupOutcome = "success" | "failed" | "pending" | "invalid";

/**
 * Settles a Kashier top-up from whatever proof is at hand. `signed` is a
 * verified webhook/redirect (or null); Kashier is asked about the session too,
 * and either one saying "paid" is enough.
 */
export async function confirmKashierTopup(topupRequestId: string, signed: KashierProof | null = null): Promise<KashierTopupOutcome> {
  const topup = await prisma.topupRequest.findUnique({
    where: { id: topupRequestId },
    select: { id: true, amount: true, method: true, status: true, checkoutId: true, createdAt: true },
  });
  if (!topup || topup.method !== TopupMethod.KASHIER) return "invalid";
  if (topup.status === TopupRequestStatus.APPROVED) return "success";

  if (signed?.merchantOrderId && signed.merchantOrderId !== topup.id) {
    console.error("[kashier topup] proof for another order", { topupRequestId, merchantOrderId: signed.merchantOrderId });
    signed = null;
  }

  const config = getKashierConfig();
  let session: KashierProof | null = null;
  if (config && topup.checkoutId) {
    session = await fetchKashierSession(config, topup.checkoutId).catch((error) => {
      console.error("[kashier topup] session lookup failed", { topupRequestId, error: String(error) });
      return null;
    });
    if (session?.merchantOrderId && session.merchantOrderId !== topup.id) {
      console.error("[kashier topup] session belongs to another order", { topupRequestId, merchantOrderId: session.merchantOrderId });
      session = null;
    }
  }

  const proofs = [session, signed].filter((p): p is KashierProof => p !== null);
  if (proofs.length === 0) return "invalid";

  const paid = proofs.find((p) => p.outcome === "paid");
  if (paid) {
    // The session was opened server-side for this amount, so a mismatch means something is badly off.
    if ((paid.amountPiasters !== null && paid.amountPiasters !== topup.amount) || (paid.currency && paid.currency.toUpperCase() !== "EGP")) {
      console.error("[kashier topup] amount mismatch", { topupRequestId, expected: topup.amount, received: paid.amountPiasters, currency: paid.currency });
      return "invalid";
    }
    const result = await settleTopupPayment({
      topupRequestId: topup.id,
      paid: true,
      paymentReference: paid.reference,
      providerLabel: "Kashier",
    });
    return result === "missing" ? "invalid" : "success";
  }

  if (topup.status === TopupRequestStatus.REJECTED) return "failed";

  const failed = proofs.find((p) => p.outcome === "failed");
  const abandoned =
    !failed &&
    session !== null &&
    SESSION_UNPAID.has((session.status ?? "").toUpperCase()) &&
    Date.now() - topup.createdAt.getTime() > ABANDONED_AFTER_MS;
  if (failed || abandoned) {
    await settleTopupPayment({
      topupRequestId: topup.id,
      paid: false,
      paymentReference: failed?.reference ?? null,
      providerLabel: "Kashier",
      failureNote: abandoned ? "صفحة دفع Kashier انتهت من غير دفع" : undefined,
    });
    return "failed";
  }
  return "pending";
}

/**
 * Hourly safety net (renew-subscriptions cron): asks Kashier about top-ups
 * still pending — credits the paid ones, closes the dead ones.
 */
export async function sweepKashierTopups(now = new Date()) {
  if (!getKashierConfig()) return { checked: 0, credited: 0, closed: 0 };
  const pending = await prisma.topupRequest.findMany({
    where: {
      method: TopupMethod.KASHIER,
      status: TopupRequestStatus.PENDING,
      checkoutId: { not: null },
      // Give the webhook a few minutes first; past a week, leave it to an admin.
      createdAt: { lte: new Date(now.getTime() - 5 * 60_000), gte: new Date(now.getTime() - 7 * 86400_000) },
    },
    select: { id: true },
    orderBy: { createdAt: "asc" },
    take: 25,
  });

  let credited = 0;
  let closed = 0;
  for (const { id } of pending) {
    const outcome = await confirmKashierTopup(id).catch((error) => {
      console.error("[kashier topup] sweep", { id, error: String(error) });
      return "invalid" as const;
    });
    if (outcome === "success") credited++;
    if (outcome === "failed") closed++;
  }
  return { checked: pending.length, credited, closed };
}
