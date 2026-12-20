"use server";

import { revalidatePath } from "next/cache";
import { PosReturnType, PosReturnStatus, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { changeBranchStock } from "@/lib/inventory/branch-stock";
import { assertCanSellInBranch, canManageOthersShifts, requirePosContext, type PosContext } from "@/lib/pos/pos-context";
import { recordStoreAudit } from "@/lib/audit/store-audit";
import { PosError, posResult, type PosResult } from "@/lib/pos/errors";
import { refundFor, refundLines, returnRefusal, returnableQuantity, type RefundOrder } from "@/lib/pos/refund";
import { POS_PAYMENT_METHODS } from "@/lib/pos/cash";
import { parseOrderCode } from "@/lib/orders/tracking";
import { latinDigits, undoArabicLayout } from "@/lib/pos/barcode";

const RETURN_ORDER_INCLUDE = {
  branch: { select: { id: true, name: true } },
  items: {
    include: {
      product: { select: { id: true, name: true, image: true, sku: true } },
    },
  },
  posReturns: {
    where: { status: PosReturnStatus.COMPLETED },
    include: { items: true },
  },
} as const;

/**
 * The order a receipt number points to: the full id, the "#A1B2C3" on the receipt
 * (and in its barcode), or the 8-character reference. The newest wins if two share it.
 */
async function findOrderByCode(storeId: string, input: string) {
  // A receipt scanned on an Arabic keyboard types "ؤ" for "c" (lib/pos/barcode.ts).
  const code = parseOrderCode(input) ?? parseOrderCode(undoArabicLayout(latinDigits(input.replace(/\s/g, ""))) ?? "");
  if (!code) return null;
  return prisma.order.findFirst({
    where: {
      storeId,
      id: code.kind === "id" ? code.value : code.kind === "suffix" ? { endsWith: code.value } : { startsWith: code.value },
    },
    orderBy: { createdAt: "desc" },
    include: RETURN_ORDER_INCLUDE,
  });
}

/**
 * A sale can be returned in the branch that sold it. Online orders (no branch)
 * can be returned at any counter once delivered; the goods enter the cashier's branch.
 */
async function findReturnableOrder(ctx: PosContext, orderCode: string) {
  const order = await findOrderByCode(ctx.storeId, orderCode);
  if (!order) throw new PosError("مفيش فاتورة بالرقم ده — اكتب الرقم اللي على الإيصال (زي A1B2C3)");
  if (order.branchId && order.branchId !== ctx.branch.id) {
    // Don't reveal other branches' sales to someone who can't access them.
    if (!ctx.branches.some((b) => b.id === order.branchId)) throw new PosError("مفيش فاتورة بالرقم ده");
    throw new PosError(`الفاتورة دي من فرع ${order.branch?.name} — المرتجع يتعمل في نفس الفرع`);
  }
  const refusal = returnRefusal(order);
  if (refusal) throw new PosError(refusal);
  return order;
}

type ReturnableOrder = Awaited<ReturnType<typeof findReturnableOrder>>;

function linesOf(order: RefundOrder & { posReturns: { items: { productId: string; quantity: number }[] }[] }) {
  return refundLines(
    order,
    order.posReturns.flatMap((r) => r.items),
  );
}

/** The order with, per item, how many pieces can still come back and what one refunds. */
export async function GetOrderForReturnAction(orderCode: string): Promise<
  PosResult<
    ReturnableOrder & {
      returnable: Record<string, { quantity: number; unitRefund: number }>;
    }
  >
> {
  return posResult(async () => {
    const ctx = await requirePosContext("pos.refund");
    const order = await findReturnableOrder(ctx, orderCode);
    const returnable: Record<string, { quantity: number; unitRefund: number }> = {};
    for (const [productId, line] of linesOf(order)) {
      returnable[productId] = { quantity: returnableQuantity(line), unitRefund: refundFor(line, 1) };
    }
    return { ...order, returnable };
  });
}

export type ReturnItemInput = {
  orderItemId?: string;
  productId: string;
  quantity: number;
  /** Ignored — the refund price always comes from the original sale. */
  unitPrice?: number;
  reason?: string;
};

export async function ProcessReturnAction(input: {
  originalOrderId: string;
  type: "FULL_RETURN" | "PARTIAL_RETURN" | "EXCHANGE";
  items: ReturnItemInput[];
  reason?: string;
  refundMethod?: string;
  notes?: string;
}): Promise<PosResult<{ id: string; refundAmount: number }>> {
  return posResult(() => processReturn(input));
}

async function processReturn(input: Parameters<typeof ProcessReturnAction>[0]) {
  const ctx = await requirePosContext("pos.refund");
  assertCanSellInBranch(ctx);
  const { userId, storeId } = ctx;

  const found = await findReturnableOrder(ctx, input.originalOrderId);
  const orderId = found.id;
  const branchId = found.branchId ?? ctx.branch.id;

  if (!input.items.length) throw new PosError("اختار منتج واحد على الأقل");
  if (!PosReturnType[input.type]) throw new PosError("نوع مرتجع غير معروف");
  const refundMethod = input.refundMethod ?? "cash";
  if (![...POS_PAYMENT_METHODS, "store_credit"].includes(refundMethod)) throw new PosError("طريقة رد فلوس غير معروفة");
  // Cash leaves a drawer: it has to be one that's open, so the count at close adds up.
  const shiftId = ctx.shift?.id ?? null;
  if (refundMethod === "cash" && !shiftId) throw new PosError("افتح وردية الأول — الفلوس الكاش بتطلع من الدرج");

  const posReturn = await prisma.$transaction(async (tx) => {
    // One return of an order at a time: a double click (or two registers) can't
    // give the same pieces back twice. The quantities are checked under the lock.
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: {
        total: true,
        shipping: true,
        items: { select: { productId: true, price: true, quantity: true, discountAmount: true } },
        posReturns: { where: { status: PosReturnStatus.COMPLETED }, select: { items: { select: { productId: true, quantity: true } } } },
      },
    });
    const lines = linesOf(order);

    // The same product twice in the request counts once.
    const wanted = new Map<string, { quantity: number; reason?: string }>();
    for (const item of input.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) throw new PosError("كمية غير صالحة");
      const prev = wanted.get(item.productId);
      wanted.set(item.productId, { quantity: (prev?.quantity ?? 0) + item.quantity, reason: item.reason ?? prev?.reason });
    }

    const returned = [...wanted].map(([productId, { quantity, reason }]) => {
      const line = lines.get(productId);
      if (!line) throw new PosError("المنتج غير موجود في الطلب الأصلي");
      const returnable = returnableQuantity(line);
      if (quantity > returnable) {
        throw new PosError(`لا يمكن إرجاع ${quantity} قطعة — القابل للإرجاع: ${returnable}`);
      }
      const refund = refundFor(line, quantity);
      return { productId, quantity, reason, refund, unitPrice: Math.round(refund / quantity) };
    });
    const refundAmount = returned.reduce((sum, i) => sum + i.refund, 0);

    const created = await tx.posReturn.create({
      data: {
        storeId,
        branchId,
        shiftId,
        originalOrderId: orderId,
        cashierId: userId,
        type: PosReturnType[input.type],
        status: PosReturnStatus.COMPLETED,
        reason: input.reason,
        refundAmount,
        refundMethod,
        notes: input.notes,
        processedAt: new Date(),
        items: {
          create: returned.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            reason: i.reason,
          })),
        },
      },
    });

    // Restock into the branch the goods came back to
    for (const item of returned) {
      const moved = await changeBranchStock(tx, { storeId, branchId, productId: item.productId, delta: item.quantity });

      await tx.stockMovement.create({
        data: {
          storeId,
          branchId,
          productId: item.productId,
          type: StockMovementType.RETURN,
          quantity: item.quantity,
          stockBefore: moved!.before,
          stockAfter: moved!.after,
          reference: created.id,
          note: `إرجاع — طلب #${orderId.slice(-6).toUpperCase()}`,
          userId,
        },
      });
    }

    if (shiftId) {
      await tx.posShift.update({
        where: { id: shiftId },
        data: { totalReturns: { increment: refundAmount }, returnCount: { increment: 1 } },
      });
    }

    return { created, refundAmount, lines: returned.length };
  });
  await recordStoreAudit({
    storeId,
    actorId: userId,
    action: "pos.refund",
    resourceType: "pos_return",
    resourceId: posReturn.created.id,
    branchId,
    after: { orderId, refundAmount: posReturn.refundAmount, lines: posReturn.lines },
  });

  revalidatePath("/pos/returns");
  revalidatePath("/dashboard/orders");
  return { id: posReturn.created.id, refundAmount: posReturn.refundAmount };
}

export async function GetReturnsAction(limit = 50) {
  const ctx = await requirePosContext("pos.refund");

  return prisma.posReturn.findMany({
    where: canManageOthersShifts(ctx)
      ? { storeId: ctx.storeId, branchId: { in: ctx.branches.map((b) => b.id) } }
      : { storeId: ctx.storeId, branchId: ctx.branch.id },
    include: {
      originalOrder: { select: { id: true, fullName: true, createdAt: true } },
      cashier: { select: { name: true } },
      branch: { select: { name: true } },
      items: {
        include: { product: { select: { name: true, image: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
