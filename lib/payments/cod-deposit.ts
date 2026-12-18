/**
 * Deposit (عربون) on cash on delivery: the merchant asks shoppers who pay on
 * delivery to pay part of the order up front — a fixed amount, a percentage of
 * the order, or the shipping fee — and the courier collects the rest. Pure:
 * shared by the payment settings, the checkout, CreateOrderAction, the Paymob
 * callback, the merchant's order page, the shipment form and the invoice.
 *
 * Who is asked: every cash order, or only risky numbers (lib/fraud), or only
 * customers the store never delivered to; optionally only from an order total
 * up. How it's paid: a manual transfer the merchant set up (the same proof
 * window as a full transfer) or Paymob, when connected.
 *
 * Money is piasters everywhere. A deposit is rounded up to a whole pound, kept
 * inside the merchant's min / max and never more than the order itself.
 */
import { isManualPaymentMethod } from "@/constants/payment-methods";

export const COD_DEPOSIT_MODES = ["OFF", "FIXED", "PERCENT", "SHIPPING"] as const;
export type CodDepositMode = (typeof COD_DEPOSIT_MODES)[number];

export const COD_DEPOSIT_AUDIENCES = ["ALL", "RISKY", "NEW_CUSTOMERS"] as const;
export type CodDepositAudience = (typeof COD_DEPOSIT_AUDIENCES)[number];

/** The online way to pay a deposit (the merchant's own Paymob account). */
export const DEPOSIT_ONLINE_METHOD = "paymob";

export type CodDepositConfig = {
  mode: CodDepositMode;
  /** FIXED: piasters. PERCENT: whole percent. */
  value: number;
  min: number | null;
  max: number | null;
  minOrder: number | null;
  audience: CodDepositAudience;
  /** Allowed ways to pay; empty = every one available. */
  methods: string[];
  note: string | null;
};

export const NO_DEPOSIT: CodDepositConfig = {
  mode: "OFF",
  value: 0,
  min: null,
  max: null,
  minOrder: null,
  audience: "ALL",
  methods: [],
  note: null,
};

export const DEPOSIT_NOTE_MAX_LENGTH = 200;
/** A fixed deposit or a bound may not exceed this (100,000 EGP). */
export const DEPOSIT_AMOUNT_LIMIT = 100_000 * 100;

export type CodDepositColumns = {
  codDepositMode?: string | null;
  codDepositValue?: number | null;
  codDepositMin?: number | null;
  codDepositMax?: number | null;
  codDepositMinOrder?: number | null;
  codDepositAudience?: string | null;
  codDepositMethods?: string[] | null;
  codDepositNote?: string | null;
} | null | undefined;

const positive = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n) : null);

/** The saved settings, cleaned: anything that can't work reads as OFF. */
export function readCodDepositConfig(row: CodDepositColumns): CodDepositConfig {
  const mode = (COD_DEPOSIT_MODES as readonly string[]).includes(row?.codDepositMode ?? "") ? (row!.codDepositMode as CodDepositMode) : "OFF";
  const audience = (COD_DEPOSIT_AUDIENCES as readonly string[]).includes(row?.codDepositAudience ?? "")
    ? (row!.codDepositAudience as CodDepositAudience)
    : "ALL";
  const value = Math.max(0, Math.round(row?.codDepositValue ?? 0));
  const usable = mode === "SHIPPING" || (mode === "FIXED" && value > 0) || (mode === "PERCENT" && value >= 1 && value <= 100);
  if (mode === "OFF" || !usable) return { ...NO_DEPOSIT, note: row?.codDepositNote?.trim() || null };

  let min = positive(row?.codDepositMin);
  let max = positive(row?.codDepositMax);
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  return {
    mode,
    value: mode === "SHIPPING" ? 0 : value,
    min,
    max,
    minOrder: positive(row?.codDepositMinOrder),
    audience,
    methods: [...new Set((row?.codDepositMethods ?? []).filter((m) => typeof m === "string" && m))],
    note: row?.codDepositNote?.trim().slice(0, DEPOSIT_NOTE_MAX_LENGTH) || null,
  };
}

/** CreateOrderAction: this cash order needs a deposit and none (or no usable way) was sent. */
export class DepositRequiredError extends Error {
  readonly depositRequired = true;
}

export const isDepositOn = (config: CodDepositConfig) => config.mode !== "OFF";

/** Rounds up to a whole pound: nobody transfers 37.45 for a deposit. */
const ceilPound = (piasters: number) => Math.ceil(piasters / 100) * 100;

/**
 * The deposit for an order (piasters), before the audience is considered —
 * 0 when the order doesn't ask for one (deposit off, below the minimum order,
 * shipping-fee mode on free shipping). Never more than the order.
 */
export function depositAmountFor(config: CodDepositConfig, order: { total: number; shipping: number }): number {
  const total = Math.max(0, Math.round(order.total));
  if (!isDepositOn(config) || total <= 0) return 0;
  if (config.minOrder !== null && total < config.minOrder) return 0;

  let amount =
    config.mode === "FIXED" ? config.value : config.mode === "PERCENT" ? ceilPound((total * config.value) / 100) : Math.max(0, Math.round(order.shipping));
  if (amount <= 0) return 0;
  if (config.min !== null) amount = Math.max(amount, config.min);
  if (config.max !== null) amount = Math.min(amount, config.max);
  return Math.min(amount, total);
}

/** Whether the audience needs the shopper's phone first (reputation), so the checkout asks the server at submit. */
export const depositDependsOnPhone = (config: CodDepositConfig) => isDepositOn(config) && config.audience !== "ALL";

export type DepositShopper = {
  /** lib/fraud reputation level at checkout. */
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  /** Orders this store already delivered to the number. */
  deliveredHere: number;
};

export function audienceIncludes(config: CodDepositConfig, shopper: DepositShopper): boolean {
  switch (config.audience) {
    case "ALL":
      return true;
    case "RISKY":
      return shopper.riskLevel !== "LOW";
    case "NEW_CUSTOMERS":
      return shopper.deliveredHere === 0;
  }
}

/** The deposit this shopper must pay on this order (0 = plain cash on delivery). */
export function depositRequiredFor(config: CodDepositConfig, order: { total: number; shipping: number }, shopper: DepositShopper): number {
  if (!audienceIncludes(config, shopper)) return 0;
  return depositAmountFor(config, order);
}

/**
 * The ways the shopper can pay the deposit, in the store's order: manual
 * methods the merchant gave transfer details for, then Paymob when it works.
 * The merchant's pick narrows it; a pick that matches nothing available falls
 * back to everything, so a deposit is never asked with no way to pay it.
 */
export function depositMethodsAvailable(
  config: CodDepositConfig,
  available: { transferMethods: string[]; paymobReady: boolean },
): string[] {
  const all = [...new Set(available.transferMethods.filter(isManualPaymentMethod))];
  if (available.paymobReady) all.push(DEPOSIT_ONLINE_METHOD);
  if (config.methods.length === 0) return all;
  const picked = all.filter((m) => config.methods.includes(m));
  return picked.length ? picked : all;
}

/** What the courier collects for an order: everything, minus a deposit that was paid. */
export function cashDueOnDelivery(order: { total: number; depositAmount?: number | null; depositPaidAt?: Date | string | null }): number {
  const paid = order.depositPaidAt ? Math.max(0, order.depositAmount ?? 0) : 0;
  return Math.max(0, order.total - paid);
}

export type DepositState = "none" | "awaiting" | "review" | "paid";

/**
 * Where an order's deposit stands, for the merchant:
 * none (no deposit) · awaiting (online, not paid yet) · review (transfer sent, merchant to check) · paid.
 */
export function depositState(order: {
  depositAmount?: number | null;
  depositMethod?: string | null;
  depositPaidAt?: Date | string | null;
}): DepositState {
  if (!order.depositAmount || order.depositAmount <= 0) return "none";
  if (order.depositPaidAt) return "paid";
  return order.depositMethod === DEPOSIT_ONLINE_METHOD ? "awaiting" : "review";
}
