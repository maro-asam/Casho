import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, ShoppingCart } from "lucide-react";
import { OrderSource, OrderStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { REAL_STORE_ORDERS } from "@/lib/demo-stores/where";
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
import { ORDER_STATUS_META, fmtDateTime, fmtMoney, fmtNum, fmtRelative, pickEnum } from "../_lib/format";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("طلبات المتاجر") };
}

const PAGE_SIZE = 25;
const BASE_PATH = "/admin/orders";
const SOURCE_LABELS: Record<OrderSource, string> = { get ONLINE() { return tr("أونلاين"); }, get POS() { return tr("نقطة البيع"); }, get INSTAGRAM() { return tr("إنستجرام"); } };
const RANGES = { get "7"() { return tr("آخر ٧ أيام"); }, get "30"() { return tr("آخر ٣٠ يوم"); }, get "90"() { return tr("آخر ٩٠ يوم"); } } as const;

export default async function AdminOrdersPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await requireAdminPage();
  const params = await searchParams;
  const q = readParam(params, "q");
  const status = pickEnum(OrderStatus, readParam(params, "status"));
  const source = pickEnum(OrderSource, readParam(params, "source"));
  const rangeParam = readParam(params, "range");
  const range = rangeParam && rangeParam in RANGES ? (rangeParam as keyof typeof RANGES) : undefined;
  const since = range ? new Date(new Date().getTime() - Number(range) * 86_400_000) : undefined;

  const baseWhere: Prisma.OrderWhereInput = {
    ...REAL_STORE_ORDERS,
    ...(source && { source }),
    ...(since && { createdAt: { gte: since } }),
    ...(q && {
      OR: [
        { id: { startsWith: q } },
        { fullName: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
        { store: { name: { contains: q, mode: "insensitive" } } },
        { store: { slug: { contains: q, mode: "insensitive" } } },
      ],
    }),
  };
  const where = { ...baseWhere, ...(status && { status }) };

  const [grouped, total, totals] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], where: baseWhere, _count: { _all: true } }),
    prisma.order.count({ where }),
    prisma.order.aggregate({ where: { ...where, status: status ?? { not: "CANCELED" } }, _sum: { total: true }, _avg: { total: true }, _count: { _all: true } }),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count._all])) as Partial<Record<OrderStatus, number>>;
  const page = Math.min(readPage(params), Math.max(1, Math.ceil(total / PAGE_SIZE)));

  const [orders, activeStores] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        fullName: true,
        status: true,
        source: true,
        total: true,
        paymentMethod: true,
        createdAt: true,
        store: { select: { name: true, slug: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.order.groupBy({ by: ["storeId"], where: { ...where, status: status ?? { not: "CANCELED" } } }),
  ]);

  const now = new Date();
  const filtered = !!(q || status || source || range);

  return (
    <div className="space-y-6">
      <PageHeader title={tr("طلبات المتاجر")} description={tr("كل الطلبات على المنصة للمتابعة والدعم. إدارة الطلب نفسه بتبقى من لوحة التاجر.")} />

      <KpiStrip
        items={[
          { label: tr("قيمة الطلبات"), value: fmtMoney(totals._sum.total ?? 0), hint: status === "CANCELED" ? tr("الملغية بس") : tr("من غير الملغي") },
          { label: tr("عدد الطلبات"), value: fmtNum(totals._count._all) },
          { label: tr("متوسط الطلب"), value: fmtMoney(Math.round(totals._avg.total ?? 0)) },
          { label: tr("متاجر عليها طلبات"), value: fmtNum(activeStores.length), hint: range ? RANGES[range] : tr("من البداية") },
        ]}
      />

      <div className="space-y-4">
        <Segmented
          label={tr("حالة الطلب")}
          param="status"
          basePath={BASE_PATH}
          searchParams={params}
          segments={[
            { label: tr("الكل"), count: grouped.reduce((s, g) => s + g._count._all, 0) },
            ...(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((s) => ({ label: ORDER_STATUS_META[s].label, value: s, count: counts[s] ?? 0 })),
          ]}
        />

        <ListCard
          toolbar={
            <>
              <SearchInput placeholder={tr("ابحث برقم الطلب أو العميل أو الموبايل أو المتجر")} className="sm:max-w-sm" />
              <div className="flex gap-2">
                <SelectFilter param="source" allLabel={tr("كل القنوات")} label={tr("القناة")} options={Object.entries(SOURCE_LABELS).map(([value, label]) => ({ value, label }))} />
                <SelectFilter param="range" allLabel={tr("كل الوقت")} label={tr("الفترة")} options={Object.entries(RANGES).map(([value, label]) => ({ value, label }))} />
              </div>
            </>
          }
          footer={total > 0 && <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath={BASE_PATH} searchParams={params} noun={tr("طلب")} />}
        >
          {orders.length === 0 ? (
            filtered ? (
              <Unavailable
                icon={SearchX}
                title={tr("مفيش طلبات بالفلاتر دي")}
                action={
                  <Link href={BASE_PATH} className="text-[15px] text-primary hover:underline">
                    {tr("مسح الفلاتر")}
                  </Link>
                }
              />
            ) : (
              <Unavailable icon={ShoppingCart} title={tr("مفيش طلبات على المنصة لسه")} />
            )
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-[15px]">
                  <thead>
                    <tr className={theadRow}>
                      <th className={cn(th, "ps-4")}>{tr("الطلب")}</th>
                      <th className={th}>{tr("المتجر")}</th>
                      <th className={cn(th, "hidden lg:table-cell")}>{tr("القناة")}</th>
                      <th className={th}>{tr("الحالة")}</th>
                      <th className={cn(th, "text-end")}>{tr("الإجمالي")}</th>
                      <th className={cn(th, "hidden pe-4 text-end xl:table-cell")}>{tr("التاريخ")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.map((o) => (
                      <tr key={o.id} className="transition-colors hover:bg-muted/40">
                        <td className="py-3 ps-4">
                          <p className="font-medium">{o.fullName}</p>
                          <p className="text-[13px] text-muted-foreground">
                            <span className="font-mono" dir="ltr">
                              #{o.id.slice(0, 8)}
                            </span>{" "}
                            · {fmtNum(o._count.items)} {tr("صنف")}
                          </p>
                        </td>
                        <td className="py-3">
                          <Link href={`/admin/stores/${o.store.slug}`} className="hover:underline">
                            {o.store.name}
                          </Link>
                        </td>
                        <td className="hidden py-3 text-muted-foreground lg:table-cell">{SOURCE_LABELS[o.source]}</td>
                        <td className="py-3">
                          <StatusText tone={ORDER_STATUS_META[o.status].tone}>{ORDER_STATUS_META[o.status].label}</StatusText>
                        </td>
                        <td className="py-3 text-end font-medium tabular-nums">{fmtMoney(o.total)}</td>
                        <td className="hidden py-3 pe-4 text-end text-[13px] text-muted-foreground xl:table-cell" title={fmtDateTime(o.createdAt)}>
                          {fmtRelative(o.createdAt, now)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-border md:hidden">
                {orders.map((o) => (
                  <li key={o.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 truncate font-medium">{o.fullName}</p>
                      <span className="shrink-0 font-medium tabular-nums">{fmtMoney(o.total)}</span>
                    </div>
                    <p className="text-[13px] text-muted-foreground">
                      <Link href={`/admin/stores/${o.store.slug}`} className="hover:underline">
                        {o.store.name}
                      </Link>{" "}
                      · {fmtRelative(o.createdAt, now)}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground">
                      <StatusText tone={ORDER_STATUS_META[o.status].tone}>{ORDER_STATUS_META[o.status].label}</StatusText>
                      {SOURCE_LABELS[o.source]}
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
