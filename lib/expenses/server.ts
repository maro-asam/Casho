import "server-only";

import { prisma } from "@/lib/prisma";
import { duePeriods, recurringDay, spentAtOf, totalsByCategory, type CategoryTotal } from "./rules";

// DB side of the store expenses (lib/expenses/rules.ts holds the rules).

/** Which expenses a user sees: every one, or only their branches' (a member limited to some branches). */
export function expenseBranchWhere(branchIds: string[] | null): { branchId?: { in: string[] } } {
  return branchIds === null ? {} : { branchId: { in: branchIds } };
}

/**
 * Records the monthly expenses whose day has come and that aren't recorded yet.
 * Each month is claimed on the row (`lastPeriod`) before it's written, so two
 * requests at once record it once; a month the merchant deleted is not recorded
 * again. Never throws: the pages still load without it.
 */
export async function recordDueRecurringExpenses(storeId: string, now = new Date()) {
  try {
    const rows = await prisma.storeRecurringExpense.findMany({ where: { storeId, isActive: true } });
    for (const row of rows) {
      const periods = duePeriods(row, now);
      if (periods.length === 0) continue;
      const last = periods[periods.length - 1];
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.storeRecurringExpense.updateMany({
          where: { id: row.id, isActive: true, lastPeriod: row.lastPeriod },
          data: { lastPeriod: last },
        });
        if (claimed.count === 0) return;
        await tx.storeExpense.createMany({
          data: periods.map((period) => ({
            storeId,
            branchId: row.branchId,
            category: row.category,
            label: row.label,
            amount: row.amount,
            method: row.method,
            note: row.note,
            spentAt: spentAtOf(recurringDay(period, row.dayOfMonth)),
            recurringId: row.id,
            period,
            createdById: row.createdById,
          })),
          skipDuplicates: true,
        });
      });
    }
  } catch (error) {
    console.error("[expenses] recurring", error);
  }
}

export type ExpenseTotals = {
  total: number;
  previous: number;
  count: number;
  byCategory: CategoryTotal[];
};

/** What the store spent in [from, to) and in the period before, for the reports. */
export async function loadExpenseTotals(
  storeId: string,
  branchIds: string[] | null,
  range: { from: Date; to: Date; prevFrom: Date; prevTo: Date },
): Promise<ExpenseTotals> {
  const where = { storeId, ...expenseBranchWhere(branchIds) };
  const [rows, previous] = await Promise.all([
    prisma.storeExpense.groupBy({
      by: ["category"],
      where: { ...where, spentAt: { gte: range.from, lt: range.to } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.storeExpense.aggregate({
      where: { ...where, spentAt: { gte: range.prevFrom, lt: range.prevTo } },
      _sum: { amount: true },
    }),
  ]);
  const byCategory = totalsByCategory(
    rows.map((r) => ({ category: r.category, amount: r._sum.amount ?? 0, count: r._count._all })),
  );
  return {
    total: byCategory.reduce((sum, t) => sum + t.amount, 0),
    previous: previous._sum.amount ?? 0,
    count: byCategory.reduce((n, t) => n + t.count, 0),
    byCategory,
  };
}
