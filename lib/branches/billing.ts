// ─────────────────────────────────────────────────────────────────────────────
//  Additional-branch billing
//
//  An additional branch is opened switched off (PENDING_PAYMENT) and works only
//  once it is paid from the store's balance. When the balance is short the
//  owner tops up the difference on Kashier (TopupRequest.branchId); once that
//  top-up is credited (`settleTopupPayment`) the branch is paid from the balance.
//
//  Never twice: a charge claims the branch's next period (`billingPeriods`) and
//  writes a BranchCharge whose (branchId, period) is unique, in the same
//  transaction as the balance debit, so retried requests, replayed webhooks and
//  overlapping cron runs find the period taken and charge nothing.
//
//  BRANCH_CHARGE ledger rows are never subscription revenue or sales commission.
// ─────────────────────────────────────────────────────────────────────────────

import { BalanceTransactionType, BranchBillingInterval, BranchBillingStatus, NotificationType, Prisma, SubscriptionStatus, TopupRequestStatus } from "@prisma/client";

import { recordStoreAudit } from "@/lib/audit/store-audit";
import { applyBalanceChangeTx } from "@/lib/balance";
import { createNotification, formatPiastersAsEgp } from "@/lib/notifications/in-app";
import { prisma } from "@/lib/prisma";
import { getRenewalQuote } from "@/lib/billing/renewal";
import { isStorefrontOpen } from "@/lib/subscriptions";
import {
  BRANCH_RETRY_DAYS,
  branchPricing,
  dueForRenewal,
  needsPayment,
  nextPeriodStart,
  periodEnd,
  stillRetried,
  type BranchPricing,
} from "./pricing";

export class BranchBillingError extends Error {
  constructor(message: string, readonly code: "PRICE_CHANGED" | "INVALID" | "NOT_FOUND") {
    super(message);
  }
}

const billingSelect = {
  id: true,
  storeId: true,
  name: true,
  isDefault: true,
  isActive: true,
  billingStatus: true,
  billingInterval: true,
  billingPrice: true,
  paidUntil: true,
  billingPeriods: true,
  renewalFailedAt: true,
} satisfies Prisma.BranchSelect;

type BillingBranch = Prisma.BranchGetPayload<{ select: typeof billingSelect }>;

/** The price and interval this branch pays: the ones it was opened with. */
function termsOf(branch: Pick<BillingBranch, "billingPrice" | "billingInterval">, today: BranchPricing = branchPricing()): BranchPricing {
  return { price: branch.billingPrice ?? today.price, interval: branch.billingInterval ?? today.interval };
}

// ─── Opening a branch ────────────────────────────────────────────────────────

export type OpenBranchInput = {
  storeId: string;
  actorId: string;
  /** From the browser, one per "add branch" form: a retried request returns the same branch. */
  requestId: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  /** The price the owner confirmed, in piasters; refused when it no longer matches. */
  confirmedPrice: number;
  confirmedInterval: BranchBillingInterval;
};

/**
 * Opens an additional branch, switched off until it is paid (free when the
 * price is 0). Idempotent on requestId within the store.
 */
export async function openBranch(input: OpenBranchInput) {
  const existing = await prisma.branch.findUnique({ where: { requestId: input.requestId }, select: { ...billingSelect } });
  if (existing) {
    if (existing.storeId !== input.storeId) throw new BranchBillingError("الطلب ده مش بتاع المتجر ده", "INVALID");
    return { branch: existing, created: false };
  }

  const pricing = branchPricing();
  if (pricing.price !== input.confirmedPrice || pricing.interval !== input.confirmedInterval) {
    throw new BranchBillingError("سعر الفرع اتغيّر — راجع السعر الجديد وأكّد تاني", "PRICE_CHANGED");
  }
  const free = pricing.price === 0;

  try {
    const branch = await prisma.$transaction(async (tx) => {
      const created = await tx.branch.create({
        data: {
          storeId: input.storeId,
          name: input.name,
          address: input.address || null,
          phone: input.phone || null,
          isActive: free,
          billingStatus: free ? BranchBillingStatus.FREE : BranchBillingStatus.PENDING_PAYMENT,
          billingInterval: free ? null : pricing.interval,
          billingPrice: free ? null : pricing.price,
          requestId: input.requestId,
          createdById: input.actorId,
        },
        select: billingSelect,
      });
      await recordStoreAudit(
        {
          storeId: input.storeId,
          actorId: input.actorId,
          action: "branch.created",
          resourceType: "branch",
          resourceId: created.id,
          branchId: created.id,
          after: { name: created.name, price: pricing.price, interval: pricing.interval },
        },
        tx,
      );
      return created;
    });
    return { branch, created: true };
  } catch (error) {
    // Two submits of the same form at once: the other one made it.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const branch = await prisma.branch.findUnique({ where: { requestId: input.requestId }, select: billingSelect });
      if (branch && branch.storeId === input.storeId) return { branch, created: false };
    }
    throw error;
  }
}

// ─── Charging one period ─────────────────────────────────────────────────────

export type ChargeOutcome = "paid" | "short" | "not_needed" | "busy" | "missing";

class Abort extends Error {
  constructor(readonly outcome: ChargeOutcome) {
    super(outcome);
  }
}

/**
 * Charges the branch's next period from the balance and switches it on.
 * `renewal` = the hourly job renewing a monthly branch that is still running.
 */
async function chargePeriod(
  branch: BillingBranch,
  opts: { actorId: string | null; topupRequestId?: string | null; renewal?: boolean; now: Date },
): Promise<ChargeOutcome> {
  const { price, interval } = termsOf(branch);
  if (price <= 0) return "not_needed";
  const start = nextPeriodStart(branch, opts.now);
  const end = periodEnd(start, interval);
  const period = branch.billingPeriods;

  try {
    await prisma.$transaction(async (tx) => {
      // Claim this period: whoever moved billingPeriods first does the charge.
      const claimed = await tx.branch.updateMany({
        where: { id: branch.id, storeId: branch.storeId, billingPeriods: period, billingStatus: branch.billingStatus },
        data: { billingPeriods: { increment: 1 } },
      });
      if (claimed.count !== 1) throw new Abort("busy");

      let ledger;
      try {
        ledger = await applyBalanceChangeTx(tx, {
          storeId: branch.storeId,
          amount: -price,
          type: BalanceTransactionType.BRANCH_CHARGE,
          note: interval === BranchBillingInterval.MONTHLY
            ? `${opts.renewal ? "تجديد" : "اشتراك"} فرع «${branch.name}» — شهر`
            : `رسوم فتح فرع «${branch.name}»`,
          reference: branch.id,
        });
      } catch (error) {
        if (error instanceof Error && error.message === "Insufficient balance") throw new Abort("short");
        throw error;
      }

      await tx.branchCharge.create({
        data: {
          storeId: branch.storeId,
          branchId: branch.id,
          period,
          amount: price,
          interval,
          periodStart: start,
          periodEnd: end,
          balanceTransactionId: ledger.transaction.id,
          topupRequestId: opts.topupRequestId ?? null,
          paidById: opts.actorId,
        },
      });

      await tx.branch.update({
        where: { id: branch.id },
        data: {
          billingStatus: BranchBillingStatus.ACTIVE,
          billingInterval: interval,
          billingPrice: price,
          paidUntil: end,
          renewalFailedAt: null,
          isActive: true,
        },
      });

      await recordStoreAudit(
        {
          storeId: branch.storeId,
          actorId: opts.actorId,
          action: "branch.paid",
          resourceType: "branch",
          resourceId: branch.id,
          branchId: branch.id,
          before: { billingStatus: branch.billingStatus, isActive: branch.isActive, paidUntil: branch.paidUntil?.toISOString() ?? null },
          after: { billingStatus: BranchBillingStatus.ACTIVE, isActive: true, paidUntil: end?.toISOString() ?? null },
          metadata: { amount: price, interval, period, topupRequestId: opts.topupRequestId ?? null, balanceTransactionId: ledger.transaction.id },
        },
        tx,
      );
    });
    return "paid";
  } catch (error) {
    if (error instanceof Abort) return error.outcome;
    // The period's BranchCharge already exists: another run charged it.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return "busy";
    throw error;
  }
}

/** The owner pays for a branch from the balance (first payment, or bringing a stopped one back). */
export async function payBranchFromBalance(input: { storeId: string; branchId: string; actorId: string | null; topupRequestId?: string | null; now?: Date }): Promise<ChargeOutcome> {
  const now = input.now ?? new Date();
  const branch = await prisma.branch.findFirst({ where: { id: input.branchId, storeId: input.storeId }, select: billingSelect });
  if (!branch) return "missing";
  if (!needsPayment(branch, now)) return "not_needed";
  return chargePeriod(branch, { actorId: input.actorId, topupRequestId: input.topupRequestId, now });
}

/** How much the owner still has to top up to pay for the branch (0 = the balance covers it). */
export async function branchShortfall(storeId: string, branchId: string) {
  const [branch, store] = await Promise.all([
    prisma.branch.findFirst({ where: { id: branchId, storeId }, select: billingSelect }),
    prisma.store.findUnique({ where: { id: storeId }, select: { balance: true } }),
  ]);
  if (!branch || !store) return null;
  const { price } = termsOf(branch);
  return { branch, price, balance: store.balance, shortfall: Math.max(0, price - store.balance) };
}

// ─── After a top-up is credited ──────────────────────────────────────────────

/**
 * A credited top-up that was opened for a branch pays that branch from the
 * balance. Safe to call more than once: a paid branch needs no payment, and a
 * top-up pays at most one charge.
 */
export async function payBranchForTopup(topupRequestId: string): Promise<ChargeOutcome | "none"> {
  const topup = await prisma.topupRequest.findUnique({
    where: { id: topupRequestId },
    select: { id: true, storeId: true, status: true, branchId: true },
  });
  if (!topup?.branchId || topup.status !== TopupRequestStatus.APPROVED) return "none";
  const used = await prisma.branchCharge.count({ where: { topupRequestId: topup.id } });
  if (used > 0) return "not_needed";

  const outcome = await payBranchFromBalance({ storeId: topup.storeId, branchId: topup.branchId, actorId: null, topupRequestId: topup.id });
  if (outcome === "paid") {
    const branch = await prisma.branch.findUnique({ where: { id: topup.branchId }, select: { name: true, billingPrice: true } });
    await createNotification({
      storeId: topup.storeId,
      type: NotificationType.BRANCH_BILLING,
      title: "الفرع اتدفع واشتغل",
      message: `اتخصم ${formatPiastersAsEgp(branch?.billingPrice ?? 0)} من رصيدك وفرع «${branch?.name ?? ""}» بقى شغال.`,
      href: "/dashboard/inventory/branches",
      data: { branchId: topup.branchId, topupRequestId: topup.id },
    });
  }
  return outcome;
}

// ─── Monthly renewals ────────────────────────────────────────────────────────

/** Stops a monthly branch whose period ended unpaid. */
async function suspend(branch: BillingBranch, now: Date, reason: "short" | "store_closed") {
  const stopped = await prisma.branch.updateMany({
    where: { id: branch.id, billingStatus: BranchBillingStatus.ACTIVE, billingPeriods: branch.billingPeriods },
    // The main branch is never switched off (a monthly branch can't become the main one; this is a guard).
    data: { billingStatus: BranchBillingStatus.PAST_DUE, renewalFailedAt: now, ...(branch.isDefault ? {} : { isActive: false }) },
  });
  if (stopped.count !== 1) return false;

  const { price } = termsOf(branch);
  await recordStoreAudit({
    storeId: branch.storeId,
    actorId: null,
    action: "branch.renewal_failed",
    resourceType: "branch",
    resourceId: branch.id,
    branchId: branch.id,
    before: { billingStatus: branch.billingStatus, isActive: branch.isActive },
    after: { billingStatus: BranchBillingStatus.PAST_DUE, isActive: branch.isDefault },
    metadata: { reason, amount: price },
  });
  await createNotification({
    storeId: branch.storeId,
    type: NotificationType.BRANCH_BILLING,
    title: "فرع اتوقف لعدم الدفع",
    message:
      reason === "short"
        ? `رصيدك مش مكفّي تجديد فرع «${branch.name}» (${formatPiastersAsEgp(price)}). اشحن رصيدك وهيرجع يشتغل لوحده.`
        : `فرع «${branch.name}» اتوقف لأن اشتراك المتجر مقفول. جدّد الاشتراك وادفع الفرع عشان يرجع.`,
    href: "/dashboard/inventory/branches",
    data: { branchId: branch.id },
  });
  return true;
}

/**
 * Renews one store's monthly branches that are due, and retries the ones it
 * stopped lately (the store may have topped up). Branches are renewed only
 * while the store itself is open, so its balance goes to reopening first.
 */
export async function renewStoreBranches(storeId: string, now = new Date()) {
  const [store, branches] = await Promise.all([
    prisma.store.findUnique({ where: { id: storeId }, select: { subscriptionStatus: true } }),
    prisma.branch.findMany({
      where: {
        storeId,
        billingInterval: BranchBillingInterval.MONTHLY,
        OR: [
          { billingStatus: BranchBillingStatus.ACTIVE, paidUntil: { lte: now } },
          { billingStatus: BranchBillingStatus.PAST_DUE },
        ],
      },
      select: billingSelect,
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const counts = { renewed: 0, suspended: 0, retried: 0 };
  if (!store) return counts;
  const open = isStorefrontOpen(store.subscriptionStatus);

  for (const branch of branches) {
    if (dueForRenewal(branch, now)) {
      if (!open) {
        if (await suspend(branch, now, "store_closed")) counts.suspended += 1;
        continue;
      }
      const outcome = await chargePeriod(branch, { actorId: null, renewal: true, now });
      if (outcome === "paid") counts.renewed += 1;
      else if (outcome === "short" && (await suspend(branch, now, "short"))) counts.suspended += 1;
    } else if (open && stillRetried(branch, now)) {
      const outcome = await chargePeriod(branch, { actorId: null, now });
      if (outcome === "paid") {
        counts.retried += 1;
        await createNotification({
          storeId,
          type: NotificationType.BRANCH_BILLING,
          title: "الفرع رجع يشتغل",
          message: `اتخصم ${formatPiastersAsEgp(termsOf(branch).price)} من رصيدك وفرع «${branch.name}» رجع يشتغل.`,
          href: "/dashboard/inventory/branches",
          data: { branchId: branch.id },
        });
      }
    }
  }
  return counts;
}

const WARN_DAYS = 3;

/**
 * A heads-up 3 days before monthly branches renew when the balance won't
 * cover them — counting the store's own subscription when it renews first,
 * since it is paid first. At most once per store every 4 days (so once per
 * period), like the subscription's own warning.
 */
export async function warnUpcomingBranchRenewals(now = new Date()) {
  const soon = new Date(now.getTime() + WARN_DAYS * 86_400_000);
  const due = await prisma.branch.findMany({
    where: { billingInterval: BranchBillingInterval.MONTHLY, billingStatus: BranchBillingStatus.ACTIVE, paidUntil: { gt: now, lte: soon } },
    select: { id: true, storeId: true, name: true, billingPrice: true, billingInterval: true, paidUntil: true },
    orderBy: { paidUntil: "asc" },
    take: 2000,
  });

  const byStore = new Map<string, typeof due>();
  for (const b of due) byStore.set(b.storeId, [...(byStore.get(b.storeId) ?? []), b]);

  let warned = 0;
  for (const [storeId, branches] of byStore) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        balance: true,
        autoRenew: true,
        subscriptionStatus: true,
        subscriptionEndsAt: true,
        monthlyPrice: true,
        billingCycle: true,
        planSelected: true,
        plan: { select: { id: true, key: true, name: true, monthlyPrice: true, yearlyPrice: true } },
      },
    });
    // A closed store's branches stop anyway; its subscription is what to pay.
    if (!store || !isStorefrontOpen(store.subscriptionStatus)) continue;

    const branchTotal = branches.reduce((sum, b) => sum + termsOf(b).price, 0);
    const last = branches[branches.length - 1].paidUntil!;
    const subscriptionFirst =
      store.autoRenew &&
      store.subscriptionStatus === SubscriptionStatus.ACTIVE &&
      !!store.subscriptionEndsAt &&
      store.subscriptionEndsAt.getTime() <= last.getTime();
    const needed = branchTotal + (subscriptionFirst ? (await getRenewalQuote(store)).price : 0);
    if (store.balance >= needed) continue;

    const already = await prisma.notification.count({
      where: {
        storeId,
        type: NotificationType.BRANCH_BILLING,
        createdAt: { gte: new Date(now.getTime() - 4 * 86_400_000) },
        data: { path: ["kind"], equals: "renewal_soon" },
      },
    });
    if (already) continue;

    const shortfall = needed - store.balance;
    const first = branches[0];
    const when = first.paidUntil!.toLocaleDateString("ar-EG", { timeZone: "Africa/Cairo" });
    const what = branches.length === 1 ? `اشتراك فرع «${first.name}» بيتجدد يوم ${when}` : `اشتراك ${branches.length} فروع بيتجدد من يوم ${when}`;
    await createNotification({
      storeId,
      type: NotificationType.BRANCH_BILLING,
      title: "تجديد الفروع قرّب ورصيدك مش مكفّي",
      message: `${what}${subscriptionFirst ? " بعد تجديد اشتراك المتجر" : ""} — ناقصك ${formatPiastersAsEgp(shortfall)}. لو ما اتشحنش الفرع هيتوقف.`,
      href: `/dashboard/balance/topup?amount=${Math.ceil(shortfall / 100)}`,
      data: { kind: "renewal_soon", branchIds: branches.map((b) => b.id), shortfall },
    });
    warned += 1;
  }
  return warned;
}

/**
 * Hourly (renew-subscriptions cron): monthly renewals and retries for every
 * store, heads-ups for renewals the balance won't cover, then branches whose
 * Kashier top-up was credited but never paid them (the settle hook failed).
 */
export async function sweepBranchBilling(now = new Date()) {
  const retrySince = new Date(now.getTime() - BRANCH_RETRY_DAYS * 86_400_000);
  const stores = await prisma.branch.findMany({
    where: {
      billingInterval: BranchBillingInterval.MONTHLY,
      OR: [
        { billingStatus: BranchBillingStatus.ACTIVE, paidUntil: { lte: now } },
        { billingStatus: BranchBillingStatus.PAST_DUE, renewalFailedAt: { gte: retrySince } },
      ],
    },
    distinct: ["storeId"],
    select: { storeId: true },
    take: 1000,
  });

  const totals = { stores: stores.length, renewed: 0, suspended: 0, retried: 0, warned: 0, fromTopups: 0, errors: 0 };
  for (const { storeId } of stores) {
    try {
      const c = await renewStoreBranches(storeId, now);
      totals.renewed += c.renewed;
      totals.suspended += c.suspended;
      totals.retried += c.retried;
    } catch (error) {
      totals.errors += 1;
      console.error("[branch billing] store", storeId, error);
    }
  }

  try {
    totals.warned = await warnUpcomingBranchRenewals(now);
  } catch (error) {
    totals.errors += 1;
    console.error("[branch billing] renewal warnings", error);
  }

  const credited = await prisma.topupRequest.findMany({
    where: {
      status: TopupRequestStatus.APPROVED,
      branchId: { not: null },
      updatedAt: { gte: new Date(now.getTime() - 2 * 86_400_000) },
      branch: { billingStatus: { in: [BranchBillingStatus.PENDING_PAYMENT, BranchBillingStatus.PAST_DUE, BranchBillingStatus.CANCELED] } },
    },
    select: { id: true },
    take: 200,
  });
  for (const topup of credited) {
    try {
      if ((await payBranchForTopup(topup.id)) === "paid") totals.fromTopups += 1;
    } catch (error) {
      totals.errors += 1;
      console.error("[branch billing] topup", topup.id, error);
    }
  }
  if (totals.errors > 0) throw new Error(`branch billing: ${totals.errors} failed (${JSON.stringify(totals)})`);
  return totals;
}
