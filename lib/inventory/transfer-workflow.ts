// ─────────────────────────────────────────────────────────────────────────────
//  Stock transfers between branches: request → owner's decision → receipt
//
//    PENDING ──owner approves──▶ SHIPPED ──destination receives──▶ RECEIVED
//       │                         (stock left the source)        (arrived)
//       ├──owner rejects──▶ REJECTED     (nothing moved)
//       └──requester/owner cancels──▶ CANCELLED
//
//  Only the store owner decides (the actions check it); a manager can never
//  approve a transfer, so never their own. Approval re-checks the source
//  branch's stock and moves it in one transaction that first claims the
//  request (PENDING → SHIPPED): a double click, a second tab or a race with a
//  rejection finds it already decided and moves nothing. Every change writes a
//  StoreAuditLog row inside the same transaction.
//  Legacy APPROVED transfers (approved before this workflow) wait for the
//  owner like PENDING ones.
// ─────────────────────────────────────────────────────────────────────────────

import { Prisma, StockMovementType, TransferStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { changeBranchStock } from "@/lib/inventory/branch-stock";
import { recordStoreAudit } from "@/lib/audit/store-audit";

type Tx = Prisma.TransactionClient;

export class TransferError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransferError";
  }
}

export const MAX_TRANSFER_LINES = 100;
export const MAX_TRANSFER_QUANTITY = 100_000;
/** Statuses the owner can still decide on. */
export const AWAITING_OWNER: TransferStatus[] = [TransferStatus.PENDING, TransferStatus.APPROVED];

export type TransferLineInput = { productId: string; variantId?: string | null; requestedQuantity: number };
export type TransferLine = { productId: string; variantId: string | null; requestedQuantity: number };

/** Cleans the requested lines: whole positive quantities, one line per product/variant. Pure. */
export function cleanTransferLines(items: readonly TransferLineInput[]): TransferLine[] | { error: string } {
  if (!Array.isArray(items) || items.length === 0) return { error: "أضف منتج واحد على الأقل" };
  const merged = new Map<string, TransferLine>();
  for (const raw of items) {
    if (!raw || typeof raw.productId !== "string" || !raw.productId) return { error: "منتج غير صالح" };
    const variantId = typeof raw.variantId === "string" && raw.variantId ? raw.variantId : null;
    const qty = Number(raw.requestedQuantity);
    if (!Number.isInteger(qty) || qty <= 0) return { error: "الكمية لازم تكون رقم صحيح أكبر من صفر" };
    const key = `${raw.productId}:${variantId ?? ""}`;
    const line = merged.get(key);
    const total = (line?.requestedQuantity ?? 0) + qty;
    if (total > MAX_TRANSFER_QUANTITY) return { error: "الكمية كبيرة جدًا" };
    merged.set(key, { productId: raw.productId, variantId, requestedQuantity: total });
  }
  if (merged.size > MAX_TRANSFER_LINES) return { error: `أقصى عدد منتجات في التحويل الواحد ${MAX_TRANSFER_LINES}` };
  return [...merged.values()];
}

const ref = (id: string) => id.slice(-6).toUpperCase();
/** Up to 100 lines, a few statements each: more than Prisma's 5 s default on a slow day. */
const LONG_TX = { timeout: 30_000, maxWait: 10_000 };

// ── Request ──────────────────────────────────────────────────────────────────

export async function requestTransfer(input: {
  storeId: string;
  actorId: string;
  fromBranchId: string;
  toBranchId: string;
  notes?: string | null;
  reference?: string | null;
  items: readonly TransferLineInput[];
}) {
  const lines = cleanTransferLines(input.items);
  if ("error" in lines) throw new TransferError(lines.error);
  if (input.fromBranchId === input.toBranchId) throw new TransferError("مينفعش تحوّل من فرع لنفسه");

  const branches = await prisma.branch.findMany({
    where: { id: { in: [input.fromBranchId, input.toBranchId] }, storeId: input.storeId },
    select: { id: true, isActive: true },
  });
  const from = branches.find((b) => b.id === input.fromBranchId);
  const to = branches.find((b) => b.id === input.toBranchId);
  if (!from || !from.isActive) throw new TransferError("فرع الإرسال مش متاح");
  if (!to || !to.isActive) throw new TransferError("فرع الاستلام مش متاح");

  // Every product (and variant) must be this store's.
  const productIds = [...new Set(lines.map((l) => l.productId))];
  const variantIds = lines.flatMap((l) => (l.variantId ? [l.variantId] : []));
  const [products, variants] = await Promise.all([
    prisma.product.count({ where: { id: { in: productIds }, storeId: input.storeId } }),
    variantIds.length
      ? prisma.productVariant.findMany({ where: { id: { in: variantIds }, storeId: input.storeId }, select: { id: true, productId: true } })
      : [],
  ]);
  if (products !== productIds.length) throw new TransferError("في منتج مش من متجرك");
  const variantProduct = new Map(variants.map((v) => [v.id, v.productId]));
  if (lines.some((l) => l.variantId && variantProduct.get(l.variantId) !== l.productId)) throw new TransferError("في متغير مش تبع المنتج بتاعه");

  const notes = input.notes?.trim().slice(0, 1000) || null;
  const reference = input.reference?.trim().slice(0, 100) || null;

  return prisma.$transaction(async (tx) => {
    const transfer = await tx.stockTransfer.create({
      data: {
        storeId: input.storeId,
        fromBranchId: from.id,
        toBranchId: to.id,
        notes,
        reference,
        createdById: input.actorId,
        status: TransferStatus.PENDING,
        items: { create: lines.map((l) => ({ storeId: input.storeId, ...l })) },
      },
      select: { id: true },
    });
    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actorId,
        action: "transfer.requested",
        resourceType: "transfer",
        resourceId: transfer.id,
        branchId: from.id,
        after: { status: "PENDING", fromBranchId: from.id, toBranchId: to.id, lines: lines.length, units: lines.reduce((n, l) => n + l.requestedQuantity, 0) },
      },
      tx,
    );
    return transfer;
  });
}

// ── Decide (the owner) ───────────────────────────────────────────────────────

type ClaimedTransfer = {
  id: string;
  fromBranchId: string;
  toBranchId: string;
  createdById: string;
  items: { id: string; productId: string; variantId: string | null; requestedQuantity: number; shippedQuantity: number; receivedQuantity: number }[];
};

async function loadForDecision(tx: Tx, storeId: string, transferId: string): Promise<ClaimedTransfer & { status: TransferStatus }> {
  const transfer = await tx.stockTransfer.findFirst({
    where: { id: transferId, storeId },
    select: {
      id: true,
      status: true,
      fromBranchId: true,
      toBranchId: true,
      createdById: true,
      items: { select: { id: true, productId: true, variantId: true, requestedQuantity: true, shippedQuantity: true, receivedQuantity: true } },
    },
  });
  if (!transfer) throw new TransferError("طلب التحويل مش موجود");
  return transfer;
}

/** Takes the units out of the source branch (in transit). Throws when the branch doesn't have them. */
async function shipItems(tx: Tx, storeId: string, actorId: string, transfer: ClaimedTransfer) {
  for (const item of transfer.items) {
    const qty = item.requestedQuantity;
    const moved = await changeBranchStock(tx, { storeId, branchId: transfer.fromBranchId, productId: item.productId, delta: -qty, requireAvailable: true });
    if (!moved) throw new TransferError("الكمية المطلوبة مش موجودة في فرع الإرسال دلوقتي — راجع المخزون");

    if (item.variantId) {
      const variantRow = await tx.branchInventory.updateMany({
        where: { branchId: transfer.fromBranchId, productId: item.productId, variantId: item.variantId, quantity: { gte: qty } },
        data: { quantity: { decrement: qty } },
      });
      if (variantRow.count !== 1) throw new TransferError("كمية المتغير المطلوبة مش موجودة في فرع الإرسال");
      await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { decrement: qty } } });
    }

    await tx.stockTransferItem.update({ where: { id: item.id }, data: { shippedQuantity: qty } });
    await tx.stockMovement.create({
      data: {
        storeId,
        productId: item.productId,
        variantId: item.variantId,
        branchId: transfer.fromBranchId,
        type: StockMovementType.TRANSFER_OUT,
        quantity: -qty,
        stockBefore: moved.before,
        stockAfter: moved.after,
        reference: transfer.id,
        note: `تحويل خارج — ${ref(transfer.id)}`,
        userId: actorId,
      },
    });
    item.shippedQuantity = qty;
  }
}

/**
 * Puts arrived units into the destination branch. `quantities` maps item id →
 * units arriving now (default: everything still on the way). Each item is
 * claimed with a conditional update, so two receipts can't add the same units.
 * Returns whether everything shipped has now arrived.
 */
async function receiveItems(tx: Tx, storeId: string, actorId: string, transfer: ClaimedTransfer, quantities?: Map<string, number>) {
  let received = 0;
  for (const item of transfer.items) {
    const open = item.shippedQuantity - item.receivedQuantity;
    const wanted = quantities ? Math.floor(quantities.get(item.id) ?? 0) : open;
    const qty = Math.min(wanted, open);
    if (qty <= 0) continue;

    const claimed = await tx.stockTransferItem.updateMany({
      where: { id: item.id, receivedQuantity: item.receivedQuantity },
      data: { receivedQuantity: { increment: qty } },
    });
    if (claimed.count !== 1) throw new TransferError("في استلام تاني اتسجّل لنفس التحويل — حدّث الصفحة");

    const moved = await changeBranchStock(tx, { storeId, branchId: transfer.toBranchId, productId: item.productId, delta: qty });
    if (item.variantId) {
      await tx.branchInventory.upsert({
        where: { branchId_productId_variantId: { branchId: transfer.toBranchId, productId: item.productId, variantId: item.variantId } },
        create: { storeId, branchId: transfer.toBranchId, productId: item.productId, variantId: item.variantId, quantity: qty },
        update: { quantity: { increment: qty } },
      });
      await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: qty } } });
    }
    await tx.stockMovement.create({
      data: {
        storeId,
        productId: item.productId,
        variantId: item.variantId,
        branchId: transfer.toBranchId,
        type: StockMovementType.TRANSFER_IN,
        quantity: qty,
        stockBefore: moved!.before,
        stockAfter: moved!.after,
        reference: transfer.id,
        note: `تحويل داخل — ${ref(transfer.id)}`,
        userId: actorId,
      },
    });
    item.receivedQuantity += qty;
    received += qty;
  }
  const complete = transfer.items.every((i) => i.receivedQuantity >= i.shippedQuantity);
  return { received, complete };
}

/**
 * The owner approves: the units leave the source branch now (re-checked
 * against its stock). With `receiveNow` they also land in the destination and
 * the transfer completes in the same step.
 */
export async function approveTransfer(input: { storeId: string; transferId: string; actorId: string; receiveNow?: boolean }) {
  return prisma.$transaction(async (tx) => {
    const transfer = await loadForDecision(tx, input.storeId, input.transferId);
    if (!AWAITING_OWNER.includes(transfer.status)) throw new TransferError("الطلب ده اتاخد فيه قرار خلاص");

    const now = new Date();
    const claim = await tx.stockTransfer.updateMany({
      where: { id: transfer.id, status: { in: AWAITING_OWNER } },
      data: { status: TransferStatus.SHIPPED, approvedById: input.actorId, approvedAt: now, shippedAt: now },
    });
    if (claim.count !== 1) throw new TransferError("الطلب ده اتاخد فيه قرار خلاص");

    await shipItems(tx, input.storeId, input.actorId, transfer);
    let status: TransferStatus = TransferStatus.SHIPPED;
    if (input.receiveNow) {
      const { complete } = await receiveItems(tx, input.storeId, input.actorId, transfer);
      if (complete) {
        status = TransferStatus.RECEIVED;
        await tx.stockTransfer.update({ where: { id: transfer.id }, data: { status, receivedAt: now } });
      }
    }

    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actorId,
        action: "transfer.approved",
        resourceType: "transfer",
        resourceId: transfer.id,
        branchId: transfer.fromBranchId,
        before: { status: transfer.status },
        after: { status, units: transfer.items.reduce((n, i) => n + i.requestedQuantity, 0) },
      },
      tx,
    );
    return { status, requesterId: transfer.createdById };
  }, LONG_TX);
}

export async function rejectTransfer(input: { storeId: string; transferId: string; actorId: string; reason?: string | null }) {
  const reason = input.reason?.trim().slice(0, 500) || null;
  return prisma.$transaction(async (tx) => {
    const transfer = await loadForDecision(tx, input.storeId, input.transferId);
    if (!AWAITING_OWNER.includes(transfer.status)) throw new TransferError("الطلب ده اتاخد فيه قرار خلاص");
    const claim = await tx.stockTransfer.updateMany({
      where: { id: transfer.id, status: { in: AWAITING_OWNER } },
      data: { status: TransferStatus.REJECTED, rejectedById: input.actorId, rejectedAt: new Date(), rejectionReason: reason },
    });
    if (claim.count !== 1) throw new TransferError("الطلب ده اتاخد فيه قرار خلاص");
    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actorId,
        action: "transfer.rejected",
        resourceType: "transfer",
        resourceId: transfer.id,
        branchId: transfer.fromBranchId,
        before: { status: transfer.status },
        after: { status: TransferStatus.REJECTED, reason },
      },
      tx,
    );
    return { requesterId: transfer.createdById };
  });
}

/** The requester (or the owner) withdraws a request nobody decided on yet. */
export async function cancelTransfer(input: { storeId: string; transferId: string; actorId: string; isOwner: boolean }) {
  return prisma.$transaction(async (tx) => {
    const transfer = await loadForDecision(tx, input.storeId, input.transferId);
    if (!input.isOwner && transfer.createdById !== input.actorId) throw new TransferError("بس اللي طلب التحويل أو صاحب المتجر يقدر يلغيه");
    if (!AWAITING_OWNER.includes(transfer.status)) throw new TransferError("مينفعش تلغي تحويل اتاخد فيه قرار");
    const claim = await tx.stockTransfer.updateMany({
      where: { id: transfer.id, status: { in: AWAITING_OWNER } },
      data: { status: TransferStatus.CANCELLED, cancelledById: input.actorId, cancelledAt: new Date() },
    });
    if (claim.count !== 1) throw new TransferError("الطلب ده اتاخد فيه قرار خلاص");
    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actorId,
        action: "transfer.cancelled",
        resourceType: "transfer",
        resourceId: transfer.id,
        branchId: transfer.fromBranchId,
        before: { status: transfer.status },
        after: { status: TransferStatus.CANCELLED },
      },
      tx,
    );
  });
}

/** The destination branch confirms what arrived (all of it, or part). */
export async function receiveTransfer(input: {
  storeId: string;
  transferId: string;
  actorId: string;
  items?: { itemId: string; receivedQuantity: number }[];
}) {
  return prisma.$transaction(async (tx) => {
    const transfer = await loadForDecision(tx, input.storeId, input.transferId);
    if (transfer.status !== TransferStatus.SHIPPED) throw new TransferError("التحويل ده مش في الطريق");
    const quantities = input.items ? new Map(input.items.map((i) => [i.itemId, Number(i.receivedQuantity)])) : undefined;
    const { received, complete } = await receiveItems(tx, input.storeId, input.actorId, transfer, quantities);
    if (received === 0) throw new TransferError("مفيش كميات للاستلام");
    if (complete) {
      const done = await tx.stockTransfer.updateMany({
        where: { id: transfer.id, status: TransferStatus.SHIPPED },
        data: { status: TransferStatus.RECEIVED, receivedAt: new Date() },
      });
      if (done.count !== 1) throw new TransferError("التحويل ده اتقفل خلاص");
    }
    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actorId,
        action: "transfer.received",
        resourceType: "transfer",
        resourceId: transfer.id,
        branchId: transfer.toBranchId,
        after: { units: received, complete },
      },
      tx,
    );
    return { complete };
  }, LONG_TX);
}
