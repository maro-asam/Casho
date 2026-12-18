import { Prisma, SalesCommissionKind, SalesCommissionStatus, SalesRepAdjustmentKind } from "@prisma/client";
import { commissionTermsFor } from "./engine";
import { SALES_CURRENCY, refundClawback } from "./rules";

/**
 * Fixing a customer that was attributed to the wrong rep: the commissions
 * another rep earned on the customer's payments since `from` go to `toSalesRepId`.
 *
 * Each one is worked out again for the new rep (their tier position and
 * campaign at the payment, as the engine would have), refund clawbacks too.
 * - Not paid out yet: the commission row itself moves to the new rep.
 * - Already paid out: the row stays in the old rep's history; the old rep gets a
 *   deduction of what they were credited and the new rep a bonus of what they
 *   earn, both settled by the next payout.
 * Campaign bonuses (BONUS rows) and voided commissions are left alone.
 *
 * Runs inside the reassignment's transaction, with the attribution row locked.
 */
export type MoveCommissionsResult = { moved: number; settled: number; commissionIds: string[] };

const VOID: SalesCommissionStatus[] = [SalesCommissionStatus.REJECTED, SalesCommissionStatus.REVERSED];
const AUTO_HOLD_PREFIX = "المندوب موقوف";

export async function moveCommissionsToRep(
  tx: Prisma.TransactionClient,
  input: { attributionId: string; toSalesRepId: string; from: Date; actorUserId: string; reason: string },
): Promise<MoveCommissionsResult> {
  const { attributionId, toSalesRepId, from, actorUserId, reason } = input;
  const result: MoveCommissionsResult = { moved: 0, settled: 0, commissionIds: [] };

  const commissions = await tx.salesCommission.findMany({
    where: {
      attributionId,
      salesRepId: { not: toSalesRepId },
      kind: { not: SalesCommissionKind.BONUS },
      status: { notIn: VOID },
      paymentAt: { gte: from },
    },
    orderBy: { paymentAt: "asc" },
    select: {
      id: true,
      kind: true,
      status: true,
      statusReason: true,
      salesRepId: true,
      balanceTransactionId: true,
      rateBps: true,
      amount: true,
      tier: true,
      customerPosition: true,
      campaignId: true,
      campaignReason: true,
      ruleId: true,
      eligibleUntil: true,
      payoutId: true,
      adjustments: {
        orderBy: { createdAt: "asc" },
        select: { id: true, amount: true, source: true, balanceTransactionId: true, payoutId: true },
      },
    },
  });

  for (const c of commissions) {
    const charge = await tx.balanceTransaction.findUnique({
      where: { id: c.balanceTransactionId },
      select: { amount: true, createdAt: true, storeId: true },
    });
    const rule = await tx.salesCommissionRule.findUniqueOrThrow({ where: { id: c.ruleId } });
    const terms = charge
      ? await commissionTermsFor(tx, {
          salesRepId: toSalesRepId,
          attributionId,
          charge,
          isFirstCharge: c.kind === SalesCommissionKind.ACQUISITION,
          eligibleUntil: c.eligibleUntil,
          rule,
        })
      : null;

    // What the new rep earns; the old snapshot when it can't be worked out again.
    const next = terms
      ? {
          rateBps: terms.rateBps,
          amount: terms.amount,
          tier: terms.decision.kind === "ACQUISITION" ? terms.decision.tier : null,
          customerPosition: terms.decision.kind === "ACQUISITION" ? terms.decision.customerPosition : null,
          campaignId: terms.campaignReason && terms.campaign ? terms.campaign.id : null,
          campaignReason: terms.campaignReason,
        }
      : {
          rateBps: c.rateBps,
          amount: c.amount,
          tier: c.tier,
          customerPosition: c.customerPosition,
          campaignId: c.campaignId,
          campaignReason: c.campaignReason,
        };

    // Refund clawbacks follow the new rate (capped at the net, as the engine does); admin ones stay as they were.
    let net = next.amount;
    const adjustments: { id: string; amount: number; payoutId: string | null }[] = [];
    for (const a of c.adjustments) {
      let amount = a.amount;
      if (a.source === "REFUND_CREDIT" && a.balanceTransactionId && next.rateBps !== c.rateBps) {
        const refund = await tx.balanceTransaction.findUnique({ where: { id: a.balanceTransactionId }, select: { amount: true } });
        if (refund) amount = -refundClawback({ refundAmount: refund.amount, commissionRateBps: next.rateBps, commissionNet: net });
      }
      net += amount;
      adjustments.push({ id: a.id, amount, payoutId: a.payoutId });
    }
    const oldNet = c.amount + c.adjustments.reduce((s, a) => s + a.amount, 0);
    const before = { salesRepId: c.salesRepId, rateBps: c.rateBps, amount: c.amount, net: oldNet, status: c.status };

    if (!c.payoutId) {
      // Claim the row on what we read: a concurrent payout or status change makes this a no-op.
      const claimed = await tx.salesCommission.updateMany({
        where: { id: c.id, salesRepId: c.salesRepId, status: c.status, payoutId: null },
        data: {
          salesRepId: toSalesRepId,
          ...next,
          // A hold that only meant "the old rep is disabled" doesn't apply to an active rep.
          ...(c.status === SalesCommissionStatus.ON_HOLD && c.statusReason?.startsWith(AUTO_HOLD_PREFIX)
            ? { status: SalesCommissionStatus.APPROVED, statusReason: null }
            : {}),
        },
      });
      if (claimed.count !== 1) throw new Error("COMMISSION_CHANGED");
      for (const a of adjustments) {
        if (a.payoutId) continue; // already settled with the old rep — stays in their history
        await tx.salesCommissionAdjustment.update({ where: { id: a.id }, data: { salesRepId: toSalesRepId, amount: a.amount } });
      }
      await tx.salesAuditLog.create({
        data: {
          actorUserId,
          action: "commission_moved",
          entityType: "SalesCommission",
          entityId: c.id,
          salesRepId: toSalesRepId,
          before,
          after: { salesRepId: toSalesRepId, rateBps: next.rateBps, amount: next.amount, net },
          reason,
        },
      });
      result.moved += 1;
      result.commissionIds.push(c.id);
      continue;
    }

    // Paid out already: settle the difference through the reps' next payouts.
    const note = `عمولة عميل اتنسب بالغلط — اتنقلت للمندوب الصح (${reason})`.slice(0, 500);
    if (oldNet > 0) {
      await tx.salesRepAdjustment.create({
        data: {
          salesRepId: c.salesRepId,
          kind: SalesRepAdjustmentKind.DEDUCTION,
          amount: -oldNet,
          currency: SALES_CURRENCY,
          reason: note,
          actorUserId,
        },
      });
    }
    if (net > 0) {
      await tx.salesRepAdjustment.create({
        data: {
          salesRepId: toSalesRepId,
          kind: SalesRepAdjustmentKind.BONUS,
          amount: net,
          currency: SALES_CURRENCY,
          reason: `عمولة عميل اتنسب لمندوب تاني بالغلط — اتنقلت لك (${reason})`.slice(0, 500),
          actorUserId,
        },
      });
    }
    await tx.salesAuditLog.create({
      data: {
        actorUserId,
        action: "commission_moved_after_payout",
        entityType: "SalesCommission",
        entityId: c.id,
        salesRepId: toSalesRepId,
        before,
        after: { salesRepId: toSalesRepId, deductedFromOldRep: oldNet, creditedToNewRep: net },
        reason,
      },
    });
    result.settled += 1;
  }

  return result;
}
