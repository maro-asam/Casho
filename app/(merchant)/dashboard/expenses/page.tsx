import Link from "next/link";
import { CalendarClock, ChevronLeft, ChevronRight, ReceiptText, Repeat, TrendingDown, Wallet } from "lucide-react";
import type { Metadata } from "next";

import {
  appleButton,
  Card,
  hrefWith,
  LargeTitle,
  ListCard,
  Metric,
  Pager,
  readPage,
  readParam,
  SelectFilter,
  Tag,
  Unavailable,
  type SearchParamsRecord,
} from "@/components/saas-page";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { prisma } from "@/lib/prisma";
import { getDashboardStoreFor } from "@/lib/store/store-guard";
import { expenseBranchWhere, recordDueRecurringExpenses } from "@/lib/expenses/server";
import {
  addMonths,
  cairoPeriod,
  dayOfSpentAt,
  EXPENSE_CATEGORY_KEYS,
  expenseCategoryLabel,
  expenseMethodLabel,
  expenseTitle,
  isExpenseCategory,
  isPeriod,
  periodBounds,
  totalsByCategory,
} from "@/lib/expenses/rules";
import { cairoDayKey } from "@/app/(merchant)/dashboard/reports/_lib/range";
import { formatMoney, formatNumber, formatPercent, percentChange } from "../_components/overview/format";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { ExpenseFormDialog, type ExpenseFormValues } from "./_components/expense-form-dialog";
import { ExpenseRowMenu, RecurringRowMenu } from "./_components/expense-menus";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("المصروفات") };
}

const PAGE_SIZE = 30;
const monthFormat = lazyIntl.date({ timeZone: "UTC", month: "long", year: "numeric" });
const dayFormat = lazyIntl.date({ timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

const monthName = (period: string) => monthFormat.format(new Date(`${period}-15T00:00:00Z`));
const dayName = (day: string) => dayFormat.format(new Date(`${day}T12:00:00Z`));
const pounds = (piasters: number) => String(piasters / 100);

export default async function ExpensesPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  await requireUserId();
  const ctx = await getDashboardStoreFor("finance.expenses");
  if (!ctx) {
    return (
      <div className="apple-card" dir={tdir()}>
        <Unavailable icon={ReceiptText} title={tr("المصروفات")} description={tr("صاحب المتجر مش مديك صلاحية المصروفات.")} />
      </div>
    );
  }

  const params = await searchParams;
  const now = new Date();
  const current = cairoPeriod(now);
  const rawMonth = readParam(params, "month");
  const month = isPeriod(rawMonth) && rawMonth <= current ? rawMonth : current;
  const rawCategory = readParam(params, "category");
  const category = isExpenseCategory(rawCategory) ? rawCategory : undefined;
  const page = readPage(params);

  await recordDueRecurringExpenses(ctx.storeId, now);

  const branches = await prisma.branch.findMany({
    where: { storeId: ctx.storeId, ...(ctx.branchIds === null ? {} : { id: { in: ctx.branchIds } }) },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: { id: true, name: true },
  });
  const rawBranch = readParam(params, "branch");
  const branch = rawBranch && branches.some((b) => b.id === rawBranch) ? rawBranch : undefined;

  const bounds = periodBounds(month);
  const prevBounds = periodBounds(addMonths(month, -1));
  const scope = { storeId: ctx.storeId, ...expenseBranchWhere(ctx.branchIds), ...(branch ? { branchId: branch } : {}) };
  const inMonth = { ...scope, spentAt: { gte: bounds.from, lt: bounds.to } };
  const listWhere = { ...inMonth, ...(category ? { category } : {}) };

  const [grouped, previous, total, items, recurring] = await Promise.all([
    prisma.storeExpense.groupBy({ by: ["category"], where: inMonth, _sum: { amount: true }, _count: { _all: true } }),
    prisma.storeExpense.aggregate({ where: { ...scope, spentAt: { gte: prevBounds.from, lt: prevBounds.to } }, _sum: { amount: true } }),
    prisma.storeExpense.count({ where: listWhere }),
    prisma.storeExpense.findMany({
      where: listWhere,
      orderBy: [{ spentAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { branch: { select: { name: true } } },
    }),
    prisma.storeRecurringExpense.findMany({
      where: { storeId: ctx.storeId, ...expenseBranchWhere(ctx.branchIds) },
      orderBy: [{ isActive: "desc" }, { dayOfMonth: "asc" }],
      include: { branch: { select: { name: true } } },
    }),
  ]);

  const byCategory = totalsByCategory(grouped.map((g) => ({ category: g.category, amount: g._sum.amount ?? 0, count: g._count._all })));
  const monthTotal = byCategory.reduce((sum, t) => sum + t.amount, 0);
  const prevTotal = previous._sum.amount ?? 0;
  const change = percentChange(monthTotal, prevTotal) ?? 0;
  const monthlyFixed = recurring.filter((r) => r.isActive).reduce((sum, r) => sum + r.amount, 0);

  const today = cairoDayKey(now);
  const wholeStoreAllowed = ctx.branchIds === null;
  const formProps = { today, branches, wholeStoreAllowed };
  const multiBranch = branches.length > 1;
  const basePath = "/expenses";
  const monthLink = (p: string) => hrefWith(basePath, params, { month: p === current ? undefined : p, page: undefined });

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        title={tr("المصروفات")}
        subtitle={tr("كل اللي المتجر بيصرفه غير تمن البضاعة، عشان تعرف صافي ربحك.")}
        actions={
          <>
            <ExpenseFormDialog
              kind="recurring"
              {...formProps}
              trigger={{ label: tr("مصروف شهري"), look: "gray", icon: "repeat" }}
            />
            <ExpenseFormDialog
              kind="expense"
              {...formProps}
              trigger={{ label: tr("مصروف جديد"), look: "filled", icon: "plus" }}
            />
          </>
        }
      />

      {/* Month picker: one month at a time, like a bank statement. */}
      <nav aria-label={tr("الشهر")} className="flex items-center gap-2">
        <Link href={monthLink(addMonths(month, -1))} className={appleButton.tinted} aria-label={tr("الشهر اللي قبله")}>
          <ChevronRight className="size-4 ltr:-scale-x-100" />
        </Link>
        <p className="min-w-36 text-center text-[17px] font-semibold">{monthName(month)}</p>
        {month < current ? (
          <Link href={monthLink(addMonths(month, 1))} className={appleButton.tinted} aria-label={tr("الشهر اللي بعده")}>
            <ChevronLeft className="size-4 ltr:-scale-x-100" />
          </Link>
        ) : (
          <span aria-hidden className="inline-flex h-9 w-11 items-center justify-center rounded-full bg-muted text-(--label-3)">
            <ChevronLeft className="size-4 ltr:-scale-x-100" />
          </span>
        )}
        {month !== current && (
          <Link href={monthLink(current)} className={appleButton.plain}>
            {tr("الشهر ده")}
          </Link>
        )}
      </nav>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Metric
          icon={Wallet}
          title={tr("مصروفات {0}", monthName(month))}
          value={formatMoney(monthTotal)}
          note={
            prevTotal === 0 && monthTotal === 0
              ? tr("لسه مفيش مصروفات")
              : prevTotal === 0
                ? tr("مفيش مصروفات في الشهر اللي قبله")
                : change >= 0
                  ? tr("أكتر بـ {0} من الشهر اللي قبله", formatPercent(change))
                  : tr("أقل بـ {0} من الشهر اللي قبله", formatPercent(-change))
          }
        />
        <Metric
          icon={TrendingDown}
          tone="warning"
          title={tr("أكبر بند")}
          value={byCategory[0] ? expenseCategoryLabel(byCategory[0].category) : "—"}
          note={byCategory[0] ? tr("{0} · {1} من المصروفات", formatMoney(byCategory[0].amount), formatPercent((byCategory[0].amount / monthTotal) * 100)) : undefined}
        />
        <Metric
          icon={CalendarClock}
          tone="accent"
          title={tr("مصروفات ثابتة كل شهر")}
          value={formatMoney(monthlyFixed)}
          note={tr("{0} مصروف شهري شغال", formatNumber(recurring.filter((r) => r.isActive).length))}
        />
      </div>

      {byCategory.length > 1 && (
        <Card title={tr("حسب النوع")} subtitle={monthName(month)}>
          <ul className="space-y-3 px-5 pb-5">
            {byCategory.map((t) => {
              const share = monthTotal > 0 ? (t.amount / monthTotal) * 100 : 0;
              return (
                <li key={t.category} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-[15px]">
                    <Link href={hrefWith(basePath, params, { category: t.category, page: undefined })} className="hover:text-primary">
                      {expenseCategoryLabel(t.category)}
                    </Link>
                    <span className="tabular-nums">
                      {formatMoney(t.amount)} <span className="text-[13px] text-muted-foreground">· {formatPercent(share)}</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="apple-grow-x h-full rounded-full bg-primary" style={{ width: `${Math.max(2, share)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <ListCard
        toolbar={
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <SelectFilter
              param="category"
              label={tr("نوع المصروف")}
              allLabel={tr("كل الأنواع")}
              options={EXPENSE_CATEGORY_KEYS.map((key) => ({ value: key, label: expenseCategoryLabel(key) }))}
            />
            {multiBranch && (
              <SelectFilter
                param="branch"
                label={tr("الفرع")}
                allLabel={tr("كل الفروع")}
                options={branches.map((b) => ({ value: b.id, label: b.name }))}
              />
            )}
          </div>
        }
        footer={
          total > PAGE_SIZE ? <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath={basePath} searchParams={params} noun={tr("مصروف")} /> : undefined
        }
      >
        {items.length === 0 ? (
          <Unavailable
            icon={ReceiptText}
            title={category ? tr("مفيش مصروفات من النوع ده في {0}", monthName(month)) : tr("مفيش مصروفات في {0}", monthName(month))}
            description={tr("سجّل الإيجار والمرتبات والإعلانات وأي فلوس بتصرفها على المتجر، والتقارير هتحسبلك صافي الربح.")}
          />
        ) : (
          <ul className="apple-rows border-t-[0.5px] border-border [--row-inset:20px]">
            {items.map((e) => {
              const day = dayOfSpentAt(e.spentAt);
              const title = expenseTitle(e);
              const initial: Partial<ExpenseFormValues> = {
                category: e.category,
                label: e.label ?? "",
                amount: pounds(e.amount),
                method: e.method,
                branchId: e.branchId ?? "",
                note: e.note ?? "",
                day,
                receiptUrl: e.receiptUrl ?? "",
              };
              return (
                <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                      <span>{dayName(day)}</span>
                      {e.label && <span>· {expenseCategoryLabel(e.category)}</span>}
                      <span>· {expenseMethodLabel(e.method)}</span>
                      {multiBranch && <span>· {e.branch?.name ?? tr("المتجر كله")}</span>}
                      {e.shiftEntryId && <Tag tone="neutral">{tr("من درج الكاشير")}</Tag>}
                      {e.recurringId && <Tag tone="accent">{tr("شهري")}</Tag>}
                      {e.receiptUrl && (
                        <a href={e.receiptUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                          {tr("الإيصال")}
                        </a>
                      )}
                    </p>
                    {e.note && <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{e.note}</p>}
                  </div>
                  <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatMoney(e.amount)}</p>
                  <ExpenseRowMenu id={e.id} title={title} initial={initial} fromDrawer={Boolean(e.shiftEntryId)} {...formProps} />
                </li>
              );
            })}
          </ul>
        )}
      </ListCard>

      <Card
        title={tr("مصروفات شهرية ثابتة")}
        subtitle={tr("بتتسجّل لوحدها في يومها كل شهر.")}
        icon={Repeat}
        action={
          <ExpenseFormDialog
            kind="recurring"
            {...formProps}
            trigger={{ label: tr("أضف"), look: "tinted", icon: "plus" }}
          />
        }
      >
        {recurring.length === 0 ? (
          <p className="px-5 pb-5 text-[15px] text-muted-foreground">{tr("زي الإيجار والمرتبات والنت. ضيفها مرة واحدة ومش هتحتاج تكتبها كل شهر.")}</p>
        ) : (
          <ul className="apple-rows border-t-[0.5px] border-border pb-1 [--row-inset:20px]">
            {recurring.map((r) => {
              const title = expenseTitle(r);
              return (
                <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
                      <span>{tr("يوم {0} من كل شهر", formatNumber(r.dayOfMonth))}</span>
                      {multiBranch && <span>· {r.branch?.name ?? tr("المتجر كله")}</span>}
                      {!r.isActive && <Tag tone="neutral">{tr("متوقف")}</Tag>}
                    </p>
                  </div>
                  <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatMoney(r.amount)}</p>
                  <RecurringRowMenu
                    id={r.id}
                    title={title}
                    active={r.isActive}
                    initial={{
                      category: r.category,
                      label: r.label ?? "",
                      amount: pounds(r.amount),
                      method: r.method,
                      branchId: r.branchId ?? "",
                      note: r.note ?? "",
                      dayOfMonth: String(r.dayOfMonth),
                    }}
                    {...formProps}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Link href="/reports" className={appleButton.plain}>
        {tr("شوف صافي الربح في التقارير")}
        <ChevronLeft className="size-4 ltr:-scale-x-100" />
      </Link>
    </div>
  );
}
