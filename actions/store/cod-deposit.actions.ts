"use server";

import { GetCartItemsAction } from "@/actions/store/cart.actions";
import { prisma } from "@/lib/prisma";
import { depositDependsOnPhone } from "@/lib/payments/cod-deposit";
import { loadCodDepositSetup, quoteDepositForPhone } from "@/lib/payments/cod-deposit-server";

/**
 * The deposit this shopper's cash-on-delivery order asks for, when the store
 * asks only risky numbers or new customers (lib/payments/cod-deposit.ts). The
 * checkout calls it at submit with the phone typed; CreateOrderAction decides
 * again on its own. Amount in the cart summary's units (whole pounds).
 */
export async function QuoteCodDepositAction(storeSlug: string, phone: string): Promise<{ amount: number }> {
  const digits = String(phone ?? "").replace(/[\s\-()]/g, "");
  if (!/^\+?\d{8,15}$/.test(digits)) return { amount: 0 };

  const store = await prisma.store.findUnique({ where: { slug: storeSlug }, select: { id: true } });
  if (!store) return { amount: 0 };
  const setup = await loadCodDepositSetup(store.id);
  if (!depositDependsOnPhone(setup.config)) return { amount: 0 };

  const cart = await GetCartItemsAction(storeSlug);
  if (cart.digitalOnly || cart.items.length === 0) return { amount: 0 };
  const order = { total: Math.round(cart.summary.total * 100), shipping: Math.round(cart.summary.shipping * 100) };
  const amount = await quoteDepositForPhone(store.id, setup, order, digits);
  return { amount: amount / 100 };
}
