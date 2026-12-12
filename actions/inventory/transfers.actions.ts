"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, Prisma, TransferStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications/in-app";
import { can } from "@/lib/store/permissions";
import { hasAllBranchAccess } from "@/lib/store/branch-access";
import { BranchAccessError, assertBranchAllowed, requireBranchAccess, type BranchAccessContext } from "@/lib/store/branch-context";
import {
  AWAITING_OWNER,
  TransferError,
  approveTransfer,
  cancelTransfer,
  receiveTransfer,
  rejectTransfer,
  requestTransfer,
  type TransferLineInput,
} from "@/lib/inventory/transfer-workflow";

export type TransferItem = TransferLineInput;
export type TransferResult<T = object> = ({ ok: true } & T) | { ok: false; message: string };

/** Anyone who takes part in transfers: requesting, receiving or (the owner) deciding. */
const TRANSFER_PERMISSIONS = ["inventory.transfer", "inventory.receive"] as const;

function fail(error: unknown): { ok: false; message: string } {
  if (error instanceof TransferError || error instanceof BranchAccessError) return { ok: false, message: error.message };
  console.error("[transfers]", error);
  return { ok: false, message: "حصلت مشكلة — جرّب تاني" };
}

function revalidateTransfers(id?: string) {
  revalidatePath("/dashboard/inventory/transfers");
  if (id) revalidatePath(`/dashboard/inventory/transfers/${id}`);
  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard/team");
}

/**
 * Transfers a member may see: the ones that leave or reach one of their
 * branches. The owner and members of every branch see all of the store's.
 */
function visibleTransfers(ctx: BranchAccessContext): Prisma.StockTransferWhereInput {
  if (hasAllBranchAccess(ctx.access)) return { storeId: ctx.storeId };
  const ids = ctx.access.assignedBranchIds;
  return { storeId: ctx.storeId, OR: [{ fromBranchId: { in: ids } }, { toBranchId: { in: ids } }] };
}

const ref = (id: string) => id.slice(-6).toUpperCase();

// ── Request ──────────────────────────────────────────────────────────────────

export async function CreateTransferAction(data: {
  fromBranchId: string;
  toBranchId: string;
  notes?: string;
  reference?: string;
  items: TransferItem[];
  /** The owner only: approve right away (and optionally mark it received). */
  approveNow?: boolean;
  receiveNow?: boolean;
}): Promise<TransferResult<{ id: string }>> {
  try {
    const ctx = await requireBranchAccess("inventory.transfer");
    // A member may only send from a branch they work in; any active branch of the store can receive.
    assertBranchAllowed(ctx, data?.fromBranchId);

    const transfer = await requestTransfer({
      storeId: ctx.storeId,
      actorId: ctx.userId,
      fromBranchId: data.fromBranchId,
      toBranchId: data.toBranchId,
      notes: data.notes,
      reference: data.reference,
      items: data.items,
    });

    if (ctx.isOwner && data.approveNow) {
      await approveTransfer({ storeId: ctx.storeId, transferId: transfer.id, actorId: ctx.userId, receiveNow: Boolean(data.receiveNow) });
    } else {
      const [store, user] = await Promise.all([
        prisma.store.findUnique({ where: { id: ctx.storeId }, select: { userId: true } }),
        prisma.user.findUnique({ where: { id: ctx.userId }, select: { name: true, email: true } }),
      ]);
      await createNotification({
        storeId: ctx.storeId,
        userId: store?.userId,
        type: NotificationType.TRANSFER_REQUESTED,
        title: "طلب تحويل مخزون مستني موافقتك",
        message: `${user?.name ?? user?.email ?? "عضو في الفريق"} طلب تحويل #${ref(transfer.id)} بين الفروع.`,
        href: `/dashboard/inventory/transfers/${transfer.id}`,
        data: { transferId: transfer.id },
      });
    }

    revalidateTransfers(transfer.id);
    return { ok: true, id: transfer.id };
  } catch (error) {
    return fail(error);
  }
}

// ── The owner's decision ─────────────────────────────────────────────────────

async function requireOwner() {
  const ctx = await requireBranchAccess(TRANSFER_PERMISSIONS);
  if (!ctx.isOwner) throw new TransferError("صاحب المتجر بس هو اللي يوافق على التحويلات أو يرفضها");
  return ctx;
}

export async function ApproveTransferAction(transferId: string, opts: { receiveNow?: boolean } = {}): Promise<TransferResult<{ status: TransferStatus }>> {
  try {
    const ctx = await requireOwner();
    const result = await approveTransfer({ storeId: ctx.storeId, transferId, actorId: ctx.userId, receiveNow: Boolean(opts?.receiveNow) });
    if (result.requesterId !== ctx.userId) {
      await createNotification({
        userId: result.requesterId,
        type: NotificationType.TRANSFER_DECIDED,
        title: "اتوافق على طلب التحويل",
        message:
          result.status === TransferStatus.RECEIVED
            ? `تحويل #${ref(transferId)} اتوافق عليه واتسلّم.`
            : `تحويل #${ref(transferId)} اتوافق عليه والبضاعة خرجت من فرع الإرسال.`,
        href: `/dashboard/inventory/transfers/${transferId}`,
        data: { transferId, decision: "approved" },
      });
    }
    revalidateTransfers(transferId);
    return { ok: true, status: result.status };
  } catch (error) {
    return fail(error);
  }
}

export async function RejectTransferAction(transferId: string, reason?: string): Promise<TransferResult> {
  try {
    const ctx = await requireOwner();
    const result = await rejectTransfer({ storeId: ctx.storeId, transferId, actorId: ctx.userId, reason });
    if (result.requesterId !== ctx.userId) {
      await createNotification({
        userId: result.requesterId,
        type: NotificationType.TRANSFER_DECIDED,
        title: "اترفض طلب التحويل",
        message: reason?.trim() ? `تحويل #${ref(transferId)} اترفض: ${reason.trim().slice(0, 200)}` : `تحويل #${ref(transferId)} اترفض.`,
        href: `/dashboard/inventory/transfers/${transferId}`,
        data: { transferId, decision: "rejected" },
      });
    }
    revalidateTransfers(transferId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function CancelTransferAction(transferId: string): Promise<TransferResult> {
  try {
    const ctx = await requireBranchAccess("inventory.transfer");
    await cancelTransfer({ storeId: ctx.storeId, transferId, actorId: ctx.userId, isOwner: ctx.isOwner });
    revalidateTransfers(transferId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ── Receipt at the destination ───────────────────────────────────────────────

export async function ReceiveTransferAction(data: {
  transferId: string;
  receivedItems?: { itemId: string; receivedQuantity: number }[];
}): Promise<TransferResult<{ complete: boolean }>> {
  try {
    const ctx = await requireBranchAccess("inventory.receive");
    const transfer = await prisma.stockTransfer.findFirst({
      where: { id: data?.transferId, storeId: ctx.storeId },
      select: { toBranchId: true },
    });
    if (!transfer) throw new TransferError("طلب التحويل مش موجود");
    // Only someone working in the receiving branch confirms what arrived there.
    assertBranchAllowed(ctx, transfer.toBranchId);
    const result = await receiveTransfer({ storeId: ctx.storeId, transferId: data.transferId, actorId: ctx.userId, items: data.receivedItems });
    revalidateTransfers(data.transferId);
    return { ok: true, complete: result.complete };
  } catch (error) {
    return fail(error);
  }
}

// ── Reads ────────────────────────────────────────────────────────────────────

const STATUS_FILTERS = ["awaiting", "transit", "done", "closed"] as const;
export type TransferFilter = (typeof STATUS_FILTERS)[number];

const FILTER_STATUSES: Record<TransferFilter, TransferStatus[]> = {
  awaiting: AWAITING_OWNER,
  transit: [TransferStatus.SHIPPED],
  done: [TransferStatus.RECEIVED],
  closed: [TransferStatus.REJECTED, TransferStatus.CANCELLED],
};

export async function GetTransfersAction(filters: { page?: number; pageSize?: number; filter?: string; branchId?: string } = {}) {
  const ctx = await requireBranchAccess(TRANSFER_PERMISSIONS);
  const pageSize = Math.min(Math.max(Number(filters.pageSize) || 20, 1), 100);
  const filter = STATUS_FILTERS.includes(filters.filter as TransferFilter) ? (filters.filter as TransferFilter) : undefined;

  const base: Prisma.StockTransferWhereInput = {
    AND: [
      visibleTransfers(ctx),
      ...(filters.branchId ? [{ OR: [{ fromBranchId: filters.branchId }, { toBranchId: filters.branchId }] }] : []),
    ],
  };
  const where: Prisma.StockTransferWhereInput = filter ? { AND: [base, { status: { in: FILTER_STATUSES[filter] } }] } : base;

  const [grouped, total] = await Promise.all([
    prisma.stockTransfer.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
    prisma.stockTransfer.count({ where }),
  ]);
  const byStatus = new Map(grouped.map((g) => [g.status, g._count._all]));
  const counts = Object.fromEntries(
    STATUS_FILTERS.map((f) => [f, FILTER_STATUSES[f].reduce((n, s) => n + (byStatus.get(s) ?? 0), 0)]),
  ) as Record<TransferFilter, number>;
  const all = grouped.reduce((n, g) => n + g._count._all, 0);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(Number(filters.page) || 1, 1), totalPages);
  const items = await prisma.stockTransfer.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      status: true,
      reference: true,
      createdAt: true,
      fromBranch: { select: { id: true, name: true } },
      toBranch: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      items: { select: { requestedQuantity: true } },
    },
  });

  return {
    items: items.map(({ items: lines, ...t }) => ({ ...t, lines: lines.length, units: lines.reduce((n, l) => n + l.requestedQuantity, 0) })),
    counts,
    all,
    total,
    page,
    pageSize,
    totalPages,
    isOwner: ctx.isOwner,
    canRequest: can(ctx, "inventory.transfer") && ctx.branches.length > 0,
    branches: ctx.branches.map((b) => ({ id: b.id, name: b.name })),
  };
}

export async function GetTransferDetailAction(transferId: string) {
  const ctx = await requireBranchAccess(TRANSFER_PERMISSIONS);

  const transfer = await prisma.stockTransfer.findFirst({
    where: { AND: [{ id: transferId }, visibleTransfers(ctx)] },
    select: {
      id: true,
      status: true,
      reference: true,
      notes: true,
      rejectionReason: true,
      approvedAt: true,
      rejectedAt: true,
      cancelledAt: true,
      shippedAt: true,
      receivedAt: true,
      createdAt: true,
      fromBranch: { select: { id: true, name: true } },
      toBranch: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      approvedBy: { select: { name: true, email: true } },
      rejectedBy: { select: { name: true, email: true } },
      items: {
        select: {
          id: true,
          productId: true,
          variantId: true,
          requestedQuantity: true,
          shippedQuantity: true,
          receivedQuantity: true,
          product: { select: { id: true, name: true, image: true, sku: true } },
          variant: { select: { id: true, name: true } },
        },
      },
    },
  });
  if (!transfer) return null;

  // What the source branch holds right now — the owner decides with it in view.
  const productIds = [...new Set(transfer.items.map((i) => i.productId))];
  const stockRows = await prisma.branchInventory.findMany({
    where: { branchId: transfer.fromBranch.id, productId: { in: productIds } },
    select: { productId: true, variantId: true, quantity: true },
  });
  const available = new Map(stockRows.map((r) => [`${r.productId}:${r.variantId ?? ""}`, r.quantity]));

  const history = await prisma.storeAuditLog.findMany({
    where: { storeId: ctx.storeId, resourceType: "transfer", resourceId: transfer.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, action: true, after: true, createdAt: true, actor: { select: { name: true, email: true } } },
  });

  const isRequester = transfer.createdBy.id === ctx.userId;
  const awaiting = AWAITING_OWNER.includes(transfer.status);
  const inBranch = (id: string) => ctx.branches.some((b) => b.id === id);
  return {
    ...transfer,
    items: transfer.items.map((i) => ({ ...i, available: available.get(`${i.productId}:${i.variantId ?? ""}`) ?? 0 })),
    history: history.map((h) => {
      const after = (h.after ?? {}) as { status?: string; units?: number; complete?: boolean };
      return {
        id: h.id,
        action: h.action,
        actor: h.actor,
        createdAt: h.createdAt.toISOString(),
        units: typeof after.units === "number" ? after.units : null,
        complete: after.complete !== false,
        receivedNow: after.status === TransferStatus.RECEIVED,
      };
    }),
    isOwner: ctx.isOwner,
    can: {
      decide: ctx.isOwner && awaiting,
      cancel: awaiting && (ctx.isOwner || (isRequester && can(ctx, "inventory.transfer"))),
      receive: transfer.status === TransferStatus.SHIPPED && can(ctx, "inventory.receive") && inBranch(transfer.toBranch.id),
    },
  };
}

/** What the "new transfer" form needs: the branches to send from (the member's) and to (any active one). */
export async function GetTransferFormDataAction() {
  const ctx = await requireBranchAccess("inventory.transfer");
  const allActive = await prisma.branch.findMany({
    where: { storeId: ctx.storeId, isActive: true },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: { id: true, name: true, isDefault: true },
  });
  return { from: ctx.branches.map((b) => ({ id: b.id, name: b.name, isDefault: b.isDefault })), to: allActive, isOwner: ctx.isOwner };
}

/** Products with their quantity in the source branch, for the transfer form. */
export async function GetBranchStockForTransferAction(fromBranchId: string, search = "") {
  const ctx = await requireBranchAccess("inventory.transfer");
  assertBranchAllowed(ctx, fromBranchId);
  const q = String(search ?? "").trim().slice(0, 80);
  const rows = await prisma.branchInventory.findMany({
    where: {
      branchId: fromBranchId,
      variantId: null,
      quantity: { gt: 0 },
      ...(q ? { product: { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } } : {}),
    },
    orderBy: { product: { name: "asc" } },
    take: 30,
    select: { quantity: true, product: { select: { id: true, name: true, image: true, sku: true } } },
  });
  return rows.map((r) => ({ ...r.product, available: r.quantity }));
}
