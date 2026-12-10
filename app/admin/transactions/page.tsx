import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, SearchX } from "lucide-react";
import { BalanceTransactionType, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  ListCard,
  Unavailable,
  Segmented,
  PageHeader,
  Pager,
  SearchInput,
  SelectFilter,
  StatusText,
  readPage,
  readParam,
  type SearchParamsRecord,
} from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { KpiStrip, th, theadRow } from "../_components/admin-ui";
import { TX_TYPE_META, fmtDateTime, fmtMoney, fmtNum, pickEnum } from "../_lib/format";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { tr, isRtl } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("الحركات المالية") };
}

const PAGE_SIZE = 30;
const BASE_PATH = "/admin/transactions";
const RANGES = { get "7"() { return tr("آخر ٧ أيام"); }, get "30"() { return tr("آخر ٣٠ يوم"); }, get "90"() { return tr("آخر ٩٠ يوم"); }, get "365"() { return tr("آخر سنة"); } } as const;

export default async function AdminTransactionsPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await requireAdminPage();
  const params = await searchParams;
  const q = readParam(params, "q");
  const type = pickEnum(BalanceTransactionType, readParam(params, "type"));
  const rangeParam = readParam(params, "range");
  const range = rangeParam && rangeParam in RANGES ? (rangeParam as keyof typeof RANGES) : undefined;
  const since = range ? new Date(new Date().getTime() - Number(range) * 86_400_000) : undefined;

  const baseWhere: Prisma.BalanceTransactionWhereInput = {
    ...(since && { createdAt: { gte: since } }),
    ...(q && {
      OR: [
        { note: { contains: q, mode: "insensitive" } },
        { reference: { contains: q, mode: "insensitive" } },
        { store: { name: { contains: q, mode: "insensitive" } } },
        { store: { slug: { contains: q, mode: "insensitive" } } },
      ],
    }),
  };
  const where = { ...baseWhere, ...(type && { type }) };

  // Sums per type for the KPI strip, same filters minus the type tab.
  const [grouped, total] = await Promise.all([
    prisma.balanceTransaction.groupBy({ by: ["type"], where: baseWhere, _count: { _all: true }, _sum: { amount: true } }),
    prisma.balanceTransaction.count({ where }),
  ]);
  const byType = Object.fromEntries(grouped.map((g) => [g.type, g])) as Partial<Record<BalanceTransactionType, (typeof grouped)[number]>>;
  const sum = (t: BalanceTransactionType) => byType[t]?._sum.amount ?? 0;
  const page = Math.min(readPage(params), Math.max(1, Math.ceil(total / PAGE_SIZE)));

  const rows = await prisma.balanceTransaction.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      type: true,
      amount: true,
      balanceBefore: true,
      balanceAfter: true,
      note: true,
      reference: true,
      createdAt: true,
      store: { select: { name: true, slug: true } },
    },
  });

  const filtered = !!(q || type || range);
  const subscriptionNet = -sum("SUBSCRIPTION_CHARGE") - Math.abs(sum("REFUND"));

  return (
    <div className="space-y-6">
      <PageHeader title={tr("الحركات المالية")} description={tr("دفتر أرصدة كل المتاجر: شحن، خصومات اشتراك، تعديلات ومرتجعات. ده مصدر أرقام الإيراد.")} />

      <KpiStrip
        items={[
          { label: tr("صافي إيراد الاشتراكات"), value: fmtMoney(subscriptionNet), hint: tr("{0} خصم · {1}", fmtNum(byType.SUBSCRIPTION_CHARGE?._count._all ?? 0), range ? RANGES[range] : tr("من البداية")) },
          { label: tr("الشحن"), value: fmtMoney(sum("TOPUP")), hint: tr("{0} عملية", fmtNum(byType.TOPUP?._count._all ?? 0)) },
          { label: tr("تعديلات يدوية"), value: fmtMoney(sum("MANUAL_ADJUSTMENT")), hint: tr("{0} تعديل", fmtNum(byType.MANUAL_ADJUSTMENT?._count._all ?? 0)) },
          { label: tr("بونص ومكافآت"), value: fmtMoney(sum("BONUS") + sum("REFERRAL_REWARD")), hint: tr("رصيد مجاني اتضاف للتجار") },
        ]}
      />

      <div className="space-y-4">
        <Segmented
          label={tr("نوع الحركة")}
          param="type"
          basePath={BASE_PATH}
          searchParams={params}
          segments={[
            { label: tr("الكل"), count: grouped.reduce((s, g) => s + g._count._all, 0) },
            ...(Object.keys(TX_TYPE_META) as BalanceTransactionType[]).map((t) => ({ label: TX_TYPE_META[t].label, value: t, count: byType[t]?._count._all ?? 0 })),
          ]}
        />

        <ListCard
          toolbar={
            <>
              <SearchInput placeholder={tr("ابحث بالمتجر أو الملاحظة أو المرجع")} />
              <SelectFilter param="range" allLabel={tr("كل الوقت")} label={tr("الفترة")} options={Object.entries(RANGES).map(([value, label]) => ({ value, label }))} />
            </>
          }
          footer={total > 0 && <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath={BASE_PATH} searchParams={params} noun={tr("حركة")} />}
        >
          {rows.length === 0 ? (
            filtered ? (
              <Unavailable
                icon={SearchX}
                title={tr("مفيش حركات بالفلاتر دي")}
                action={
                  <Link href={BASE_PATH} className="text-sm text-primary hover:underline">
                    {tr("مسح الفلاتر")}
                  </Link>
                }
              />
            ) : (
              <Unavailable icon={ArrowLeftRight} title={tr("مفيش حركات مالية لسه")} />
            )
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={theadRow}>
                      <th className={cn(th, "ps-4")}>{tr("المتجر")}</th>
                      <th className={th}>{tr("النوع")}</th>
                      <th className={cn(th, "hidden lg:table-cell")}>{tr("ملاحظة / مرجع")}</th>
                      <th className={cn(th, "text-end")}>{tr("المبلغ")}</th>
                      <th className={cn(th, "hidden text-end xl:table-cell")}>{tr("الرصيد قبل ← بعد")}</th>
                      <th className={cn(th, "pe-4 text-end")}>{tr("التاريخ")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((tx) => (
                      <tr key={tx.id} className="transition-colors hover:bg-muted/40">
                        <td className="py-3 ps-4">
                          <Link href={`/admin/stores/${tx.store.slug}`} className="font-medium hover:underline">
                            {tx.store.name}
                          </Link>
                        </td>
                        <td className="py-3">
                          <StatusText tone={TX_TYPE_META[tx.type].tone}>{TX_TYPE_META[tx.type].label}</StatusText>
                        </td>
                        <td className="hidden max-w-72 py-3 lg:table-cell">
                          <p className="truncate text-muted-foreground" title={tx.note ?? undefined}>
                            {tx.note ?? "—"}
                          </p>
                          {tx.reference && (
                            <p className="truncate font-mono text-xs text-muted-foreground" dir="ltr">
                              <span className="block text-start">{tx.reference}</span>
                            </p>
                          )}
                        </td>
                        <td className={cn("py-3 text-end font-medium tabular-nums", tx.amount > 0 && "text-emerald-700 dark:text-emerald-400")}>
                          {/* The sign stays before the number in both languages; the cell itself aligns with the page. */}
                          <span dir="ltr">
                            {tx.amount > 0 ? "+" : ""}
                            {fmtMoney(tx.amount)}
                          </span>
                        </td>
                        <td className="hidden py-3 text-end text-xs tabular-nums text-muted-foreground xl:table-cell">
                          {fmtMoney(tx.balanceBefore)} {isRtl() ? "←" : "→"} {fmtMoney(tx.balanceAfter)}
                        </td>
                        <td className="py-3 pe-4 text-end text-xs text-muted-foreground">{fmtDateTime(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-border md:hidden">
                {rows.map((tx) => (
                  <li key={tx.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/admin/stores/${tx.store.slug}`} className="min-w-0 truncate font-medium">
                        {tx.store.name}
                      </Link>
                      <span className={cn("shrink-0 font-medium tabular-nums", tx.amount > 0 && "text-emerald-700 dark:text-emerald-400")} dir="ltr">
                        {tx.amount > 0 ? "+" : ""}
                        {fmtMoney(tx.amount)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <StatusText tone={TX_TYPE_META[tx.type].tone}>{TX_TYPE_META[tx.type].label}</StatusText>
                      {fmtDateTime(tx.createdAt)}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </ListCard>
      </div>
    </div>
  );
}
