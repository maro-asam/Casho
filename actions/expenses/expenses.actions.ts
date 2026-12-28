"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { requireDashboardStore, StoreAccessError, type StoreContext } from "@/lib/store/store-guard";
import { recordStoreAudit } from "@/lib/audit/store-audit";
import {
  dayAllowed,
  expenseSchema,
  fieldErrors,
  firstPeriodFor,
  recurringSchema,
  spentAtOf,
  cairoPeriod,
} from "@/lib/expenses/rules";
import { expenseBranchWhere } from "@/lib/expenses/server";

// Store expenses (/dashboard/expenses). Every action finds the store through
// the dashboard context with `finance.expenses`, re-validates its input, and
// keeps a member limited to some branches inside them.

export type ExpenseResult = { success: boolean; message: string; fieldErrors?: Record<string, string> };

const idSchema = z.string().uuid();
const MISSING = "المصروف مش موجود";
const NO_ACCESS = "مش مسموحلك بالمصروفات";

async function context(): Promise<StoreContext | null> {
  await requireUserId();
  try {
    return await requireDashboardStore("finance.expenses");
  } catch (error) {
    if (error instanceof StoreAccessError) return null;
    throw error;
  }
}

/** A branch of this store the user may record in; null = the whole store (only for someone who sees every branch). */
async function allowedBranch(ctx: StoreContext, branchId: string | null): Promise<{ ok: true; branchId: string | null } | { ok: false; message: string }> {
  if (branchId === null) {
    return ctx.branchIds === null ? { ok: true, branchId: null } : { ok: false, message: "اختار الفرع" };
  }
  if (ctx.branchIds !== null && !ctx.branchIds.includes(branchId)) return { ok: false, message: "الفرع ده مش من فروعك" };
  const branch = await prisma.branch.findFirst({ where: { id: branchId, storeId: ctx.storeId }, select: { id: true } });
  return branch ? { ok: true, branchId } : { ok: false, message: "الفرع مش موجود" };
}

function refresh() {
  revalidatePath("/dashboard/expenses");
  revalidatePath("/dashboard/reports");
}

const snapshot = (e: { amount: number; category: string; label: string | null; spentAt: Date; branchId: string | null }) => ({
  amount: e.amount,
  category: e.category,
  label: e.label,
  spentAt: e.spentAt.toISOString(),
  branchId: e.branchId,
});

/** Creates (id = null) or updates one expense. */
export async function SaveExpenseAction(id: string | null, input: unknown): Promise<ExpenseResult> {
  const ctx = await context();
  if (!ctx) return { success: false, message: NO_ACCESS };
  if (id !== null && !idSchema.safeParse(id).success) return { success: false, message: MISSING };

  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "راجع البيانات", fieldErrors: fieldErrors(parsed.error) };
  const { day, ...data } = parsed.data;
  if (!dayAllowed(day)) return { success: false, message: "راجع البيانات", fieldErrors: { day: "التاريخ لازم يكون النهارده أو قبله" } };

  const branch = await allowedBranch(ctx, data.branchId);
  if (!branch.ok) return { success: false, message: branch.message, fieldErrors: { branchId: branch.message } };

  const values = { ...data, branchId: branch.branchId, spentAt: spentAtOf(day) };

  if (id === null) {
    const created = await prisma.storeExpense.create({
      data: { ...values, storeId: ctx.storeId, createdById: ctx.userId },
    });
    if (!ctx.isOwner) {
      await recordStoreAudit({
        storeId: ctx.storeId,
        actorId: ctx.userId,
        action: "expense.created",
        resourceType: "expense",
        resourceId: created.id,
        branchId: created.branchId,
        after: snapshot(created),
      });
    }
    refresh();
    return { success: true, message: "اتسجّل المصروف" };
  }

  const before = await prisma.storeExpense.findFirst({
    where: { id, storeId: ctx.storeId, ...expenseBranchWhere(ctx.branchIds) },
  });
  if (!before) return { success: false, message: MISSING };
  // Cash taken from a POS drawer stays what the drawer counted: only its kind and note change.
  const update = before.shiftEntryId
    ? { category: values.category, label: values.label, note: values.note }
    : values;
  const after = await prisma.storeExpense.update({ where: { id: before.id }, data: update });
  if (!ctx.isOwner) {
    await recordStoreAudit({
      storeId: ctx.storeId,
      actorId: ctx.userId,
      action: "expense.updated",
      resourceType: "expense",
      resourceId: after.id,
      branchId: after.branchId,
      before: snapshot(before),
      after: snapshot(after),
    });
  }
  refresh();
  return { success: true, message: "اتحفظ المصروف" };
}

export async function DeleteExpenseAction(id: string): Promise<ExpenseResult> {
  const ctx = await context();
  if (!ctx) return { success: false, message: NO_ACCESS };
  if (!idSchema.safeParse(id).success) return { success: false, message: MISSING };

  const expense = await prisma.storeExpense.findFirst({
    where: { id, storeId: ctx.storeId, ...expenseBranchWhere(ctx.branchIds) },
  });
  if (!expense) return { success: false, message: MISSING };
  if (expense.shiftEntryId) {
    return { success: false, message: "ده اتسحب من درج الكاشير، فهو محسوب في الوردية. تقدر تغيّر نوعه بس." };
  }

  await prisma.storeExpense.delete({ where: { id: expense.id } });
  await recordStoreAudit({
    storeId: ctx.storeId,
    actorId: ctx.userId,
    action: "expense.deleted",
    resourceType: "expense",
    resourceId: expense.id,
    branchId: expense.branchId,
    before: snapshot(expense),
  });
  refresh();
  return { success: true, message: "اتمسح المصروف" };
}

// ── Monthly expenses ─────────────────────────────────────────────────────────

export async function SaveRecurringExpenseAction(id: string | null, input: unknown): Promise<ExpenseResult> {
  const ctx = await context();
  if (!ctx) return { success: false, message: NO_ACCESS };
  if (id !== null && !idSchema.safeParse(id).success) return { success: false, message: MISSING };

  const parsed = recurringSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "راجع البيانات", fieldErrors: fieldErrors(parsed.error) };
  const data = parsed.data;
  const branch = await allowedBranch(ctx, data.branchId);
  if (!branch.ok) return { success: false, message: branch.message, fieldErrors: { branchId: branch.message } };
  const values = { ...data, branchId: branch.branchId };

  if (id === null) {
    await prisma.storeRecurringExpense.create({
      data: { ...values, storeId: ctx.storeId, createdById: ctx.userId, startPeriod: firstPeriodFor(data.dayOfMonth) },
    });
    refresh();
    return { success: true, message: "اتضاف المصروف الشهري" };
  }

  // Months already recorded keep their amount; the change counts from the next one.
  const updated = await prisma.storeRecurringExpense.updateMany({
    where: { id, storeId: ctx.storeId, ...expenseBranchWhere(ctx.branchIds) },
    data: values,
  });
  if (updated.count === 0) return { success: false, message: MISSING };
  refresh();
  return { success: true, message: "اتحفظ المصروف الشهري" };
}

export async function SetRecurringExpenseActiveAction(id: string, active: boolean): Promise<ExpenseResult> {
  const ctx = await context();
  if (!ctx) return { success: false, message: NO_ACCESS };
  if (!idSchema.safeParse(id).success) return { success: false, message: MISSING };

  const row = await prisma.storeRecurringExpense.findFirst({
    where: { id, storeId: ctx.storeId, ...expenseBranchWhere(ctx.branchIds) },
    select: { id: true, dayOfMonth: true, lastPeriod: true },
  });
  if (!row) return { success: false, message: MISSING };

  // Switched back on: from now, never the months it was off.
  const restart = active
    ? (() => {
        const start = firstPeriodFor(row.dayOfMonth);
        return { startPeriod: start, lastPeriod: row.lastPeriod && row.lastPeriod >= cairoPeriod(new Date()) ? row.lastPeriod : null };
      })()
    : {};
  await prisma.storeRecurringExpense.update({ where: { id: row.id }, data: { isActive: active === true, ...restart } });
  refresh();
  return { success: true, message: active ? "المصروف الشهري اشتغل تاني" : "المصروف الشهري اتوقف" };
}

/** Deletes the monthly expense; the months it already recorded stay. */
export async function DeleteRecurringExpenseAction(id: string): Promise<ExpenseResult> {
  const ctx = await context();
  if (!ctx) return { success: false, message: NO_ACCESS };
  if (!idSchema.safeParse(id).success) return { success: false, message: MISSING };
  const deleted = await prisma.storeRecurringExpense.deleteMany({
    where: { id, storeId: ctx.storeId, ...expenseBranchWhere(ctx.branchIds) },
  });
  if (deleted.count === 0) return { success: false, message: MISSING };
  refresh();
  return { success: true, message: "اتمسح المصروف الشهري" };
}
