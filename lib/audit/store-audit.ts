// ─────────────────────────────────────────────────────────────────────────────
//  The store's activity log (StoreAuditLog)
//
//  Who did what in a store: team changes, transfers, stock, products, refunds,
//  branch payments. The owner reads it at /team/activity and on each member's
//  page. `recordStoreAudit` never throws — a log row must never break the
//  action it describes — except inside a transaction (`tx`), where the row is
//  part of the change and fails with it.
// ─────────────────────────────────────────────────────────────────────────────

import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type StoreAuditAction =
  | "member.created"
  | "member.invited"
  | "member.updated"
  | "member.permissions_changed"
  | "member.branches_changed"
  | "member.activated"
  | "member.deactivated"
  | "member.password_reset"
  | "member.removed"
  | "product.created"
  | "product.updated"
  | "product.deleted"
  | "inventory.adjusted"
  | "inventory.received"
  | "transfer.requested"
  | "transfer.approved"
  | "transfer.rejected"
  | "transfer.cancelled"
  | "transfer.shipped"
  | "transfer.received"
  | "branch.created"
  | "branch.updated"
  | "branch.deleted"
  | "branch.paid"
  | "branch.renewal_failed"
  | "pos.refund"
  | "pos.shift_closed"
  | "order.cancelled"
  | "order.deposit_confirmed"
  | "expense.created"
  | "expense.updated"
  | "expense.deleted";

export type StoreAuditEntry = {
  storeId: string;
  /** null = the system (an hourly job). */
  actorId: string | null;
  action: StoreAuditAction;
  resourceType: string;
  resourceId?: string | null;
  branchId?: string | null;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
  metadata?: Prisma.InputJsonValue | null;
};

type Db = Prisma.TransactionClient | PrismaClient;

function toData(entry: StoreAuditEntry): Prisma.StoreAuditLogUncheckedCreateInput {
  return {
    storeId: entry.storeId,
    actorId: entry.actorId,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId ?? null,
    branchId: entry.branchId ?? null,
    before: entry.before ?? undefined,
    after: entry.after ?? undefined,
    metadata: entry.metadata ?? undefined,
  };
}

/** Writes one row. With `tx` it is part of that transaction (and throws with it); without, it never throws. */
export async function recordStoreAudit(entry: StoreAuditEntry, tx?: Db): Promise<void> {
  if (tx) {
    await tx.storeAuditLog.create({ data: toData(entry) });
    return;
  }
  try {
    await prisma.storeAuditLog.create({ data: toData(entry) });
  } catch (error) {
    console.error("[store-audit]", entry.action, error);
  }
}

/** The keys whose values differ between two snapshots, as `{ before, after }` holding only those keys. */
export function auditDiff<T extends Record<string, unknown>>(before: T, after: T) {
  const keys = Object.keys(after).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  return {
    changed: keys,
    before: Object.fromEntries(keys.map((k) => [k, before[k] ?? null])) as Prisma.InputJsonValue,
    after: Object.fromEntries(keys.map((k) => [k, after[k] ?? null])) as Prisma.InputJsonValue,
  };
}
