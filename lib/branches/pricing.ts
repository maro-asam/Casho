/**
 * What an additional branch costs, and the pure rules of its billing. The main
 * branch is never billed (it follows the store's subscription), and branches
 * opened before branch fees existed stay FREE.
 *
 * Business rules that are configuration, not code (set on Vercel):
 * - BRANCH_PRICE_EGP — the price of one branch (default 300 EGP).
 * - BRANCH_BILLING_INTERVAL — MONTHLY (a subscription renewed on the same date
 *   every month from the store's balance, like the store's own; default) or
 *   ONE_TIME (paid once).
 * A branch keeps the price and interval it was opened with (`billingPrice`,
 * `billingInterval`), so changing them only affects branches opened later.
 */
import { BranchBillingInterval, BranchBillingStatus } from "@prisma/client";
import { addMonths } from "date-fns";

export const DEFAULT_BRANCH_PRICE_EGP = 300;
/** How far back a lapsed period still runs on from its old end (about one month). */
export const BRANCH_PERIOD_DAYS = 30;
/** A suspended monthly branch is retried automatically for this long, then it waits for the owner. */
export const BRANCH_RETRY_DAYS = 7;

const DAY = 86_400_000;

export type BranchPricing = { price: number; interval: BranchBillingInterval };

/** Today's price in piasters and interval, from the environment. Invalid values fall back to the defaults. */
export function branchPricing(env: Record<string, string | undefined> = process.env): BranchPricing {
  const egp = Number(env.BRANCH_PRICE_EGP);
  const price = Number.isFinite(egp) && egp >= 0 && egp <= 100_000 ? Math.round(egp * 100) : DEFAULT_BRANCH_PRICE_EGP * 100;
  const interval = env.BRANCH_BILLING_INTERVAL?.trim().toUpperCase() === "ONE_TIME" ? BranchBillingInterval.ONE_TIME : BranchBillingInterval.MONTHLY;
  return { price, interval };
}

/** The end of a period that starts at `start`: one calendar month, as the store's monthly plan (null = paid once, never ends). */
export function periodEnd(start: Date, interval: BranchBillingInterval): Date | null {
  return interval === BranchBillingInterval.MONTHLY ? addMonths(start, 1) : null;
}

export type BranchBilling = {
  isDefault: boolean;
  billingStatus: BranchBillingStatus;
  billingInterval: BranchBillingInterval | null;
  paidUntil: Date | null;
};

/** Whether the branch is paid for right now, so it may be switched on. */
export function billingAllowsActive(branch: BranchBilling, now = new Date()): boolean {
  switch (branch.billingStatus) {
    case BranchBillingStatus.FREE:
      return true;
    case BranchBillingStatus.ACTIVE:
    case BranchBillingStatus.CANCELED:
      if (branch.billingInterval !== BranchBillingInterval.MONTHLY) return branch.billingStatus === BranchBillingStatus.ACTIVE;
      return !!branch.paidUntil && branch.paidUntil.getTime() > now.getTime();
    default:
      return false;
  }
}

/** Whether the owner can pay for the branch now (a first payment, a lapsed period or a suspended one). */
export function needsPayment(branch: BranchBilling, now = new Date()): boolean {
  if (branch.billingStatus === BranchBillingStatus.FREE) return false;
  if (branch.billingStatus === BranchBillingStatus.PENDING_PAYMENT || branch.billingStatus === BranchBillingStatus.PAST_DUE) return true;
  // A canceled monthly branch whose paid period ran out comes back by paying.
  return branch.billingStatus === BranchBillingStatus.CANCELED && !billingAllowsActive(branch, now);
}

/**
 * Where the next paid period starts. A branch that kept working runs on from
 * its old end; one that was stopped starts today (no paying for blocked days).
 */
export function nextPeriodStart(branch: Pick<BranchBilling, "billingStatus" | "paidUntil">, now = new Date()): Date {
  const continuous = branch.billingStatus === BranchBillingStatus.ACTIVE && branch.paidUntil && branch.paidUntil.getTime() > now.getTime() - BRANCH_PERIOD_DAYS * DAY;
  return continuous ? branch.paidUntil! : now;
}

/** A monthly branch whose period ended and should be renewed from the balance. */
export function dueForRenewal(branch: BranchBilling & { isActive: boolean }, now = new Date()): boolean {
  return (
    branch.billingInterval === BranchBillingInterval.MONTHLY &&
    branch.billingStatus === BranchBillingStatus.ACTIVE &&
    !!branch.paidUntil &&
    branch.paidUntil.getTime() <= now.getTime()
  );
}

/** A suspended branch that the hourly run still retries on its own. */
export function stillRetried(branch: { billingStatus: BranchBillingStatus; renewalFailedAt: Date | null }, now = new Date()): boolean {
  return (
    branch.billingStatus === BranchBillingStatus.PAST_DUE &&
    !!branch.renewalFailedAt &&
    now.getTime() - branch.renewalFailedAt.getTime() < BRANCH_RETRY_DAYS * DAY
  );
}

/** What the owner sees for the branch's billing; null for the main and free branches. */
export type BranchBillingState = "pending" | "active" | "paid_once" | "past_due" | "canceled" | "ended";

export function billingState(branch: BranchBilling, now = new Date()): BranchBillingState | null {
  switch (branch.billingStatus) {
    case BranchBillingStatus.FREE:
      return null;
    case BranchBillingStatus.PENDING_PAYMENT:
      return "pending";
    case BranchBillingStatus.PAST_DUE:
      return "past_due";
    case BranchBillingStatus.ACTIVE:
      return branch.billingInterval === BranchBillingInterval.MONTHLY ? "active" : "paid_once";
    case BranchBillingStatus.CANCELED:
      return billingAllowsActive(branch, now) ? "canceled" : "ended";
  }
}
