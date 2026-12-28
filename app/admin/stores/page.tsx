import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, Store } from "lucide-react";
import { Prisma, SubscriptionStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { REAL_STORES } from "@/lib/demo-stores/where";
import { countUnseenStores } from "@/lib/admin/new-stores";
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
import { th, theadRow } from "../_components/admin-ui";
import { SUBSCRIPTION_META, fmtDate, fmtMoney, fmtRelative, pickEnum } from "../_lib/format";
import MarkStoresSeen from "./_components/mark-stores-seen";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("المتاجر") };
}

const PAGE_SIZE = 20;
const BASE_PATH = "/admin/stores";
const EXPIRING = "EXPIRING"; // pseudo-status: active, renews within 7 days
const SORTS = { get newest() { return tr("الأحدث"); }, get balance() { return tr("الرصيد الأعلى"); }, get ending() { return tr("ينتهي أولًا"); } } as const;

export default async function AdminStoresPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await requireAdminPage();
  const params = await searchParams;
  const q = readParam(params, "q");
  const rawStatus = readParam(params, "status");
  const status = pickEnum(SubscriptionStatus, rawStatus);
  const expiring = rawStatus === EXPIRING;
  const planParam = readParam(params, "plan");
  const sortParam = readParam(params, "sort");
  const sort = sortParam && sortParam in SORTS ? (sortParam as keyof typeof SORTS) : "newest";

  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  const planId = plans.some((p) => p.id === planParam) ? planParam : undefined;

  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 86_400_000);

  const baseWhere: Prisma.StoreWhereInput = {
    ...REAL_STORES, // Casho's demo stores have their own page
    ...(planId && { planId }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { customDomain: { contains: q, mode: "insensitive" } },
        { user: { email: { contains: q, mode: "insensitive" } } },
        { user: { name: { contains: q, mode: "insensitive" } } },
        { user: { phone_number: { contains: q } } },
      ],
    }),
  };
  const expiringWhere: Prisma.StoreWhereInput = {
    subscriptionStatus: SubscriptionStatus.ACTIVE,
    subscriptionEndsAt: { gte: now, lte: in7Days },
  };
  const where: Prisma.StoreWhereInput = {
    ...baseWhere,
    ...(status && { subscriptionStatus: status }),
    ...(expiring && expiringWhere),
  };

  const [grouped, expiringCount, total, unseen] = await Promise.all([
    prisma.store.groupBy({ by: ["subscriptionStatus"], where: baseWhere, _count: { _all: true } }),
    prisma.store.count({ where: { ...baseWhere, ...expiringWhere } }),
    prisma.store.count({ where }),
    countUnseenStores(),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g.subscriptionStatus, g._count._all])) as Partial<Record<SubscriptionStatus, number>>;
  const all = grouped.reduce((s, g) => s + g._count._all, 0);

  const page = Math.min(readPage(params), Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const orderBy: Prisma.StoreOrderByWithRelationInput[] =
    sort === "balance"
      ? [{ balance: "desc" }]
      : sort === "ending"
        ? [{ subscriptionEndsAt: { sort: "asc", nulls: "last" } }]
        : [{ createdAt: "desc" }];

  const stores = await prisma.store.findMany({
    where,
    orderBy,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      name: true,
      slug: true,
      balance: true,
      billingCycle: true,
      subscriptionStatus: true,
      subscriptionEndsAt: true,
      createdAt: true,
      plan: { select: { name: true } },
      user: { select: { email: true, name: true } },
      _count: { select: { orders: true, products: true } },
    },
  });

  const filtered = !!(q || status || expiring || planId);

  return (
    <div className="space-y-6">
      {unseen > 0 && <MarkStoresSeen at={now.toISOString()} />}
      <PageHeader title={tr("المتاجر")} description={tr("كل المتاجر على المنصة: الاشتراك، الرصيد، والنشاط. افتح أي متجر عشان تديره.")} />

      <div className="space-y-4">
        <Segmented
          label={tr("حالة الاشتراك")}
          param="status"
          basePath={BASE_PATH}
          searchParams={params}
          segments={[
            { label: tr("الكل"), count: all },
            { label: SUBSCRIPTION_META.ACTIVE.label, value: "ACTIVE", count: counts.ACTIVE ?? 0 },
            { label: tr("تنتهي خلال ٧ أيام"), value: EXPIRING, count: expiringCount },
            { label: SUBSCRIPTION_META.GRACE_PERIOD.label, value: "GRACE_PERIOD", count: counts.GRACE_PERIOD ?? 0 },
            { label: SUBSCRIPTION_META.PAST_DUE.label, value: "PAST_DUE", count: counts.PAST_DUE ?? 0 },
            { label: SUBSCRIPTION_META.INACTIVE.label, value: "INACTIVE", count: counts.INACTIVE ?? 0 },
            { label: SUBSCRIPTION_META.CANCELED.label, value: "CANCELED", count: counts.CANCELED ?? 0 },
          ]}
        />

        <ListCard
          toolbar={
            <>
              <SearchInput placeholder={tr("ابحث بالاسم أو الرابط أو بريد المالك أو موبايله")} className="sm:max-w-sm" />
              <div className="flex gap-2">
                <SelectFilter param="plan" allLabel={tr("كل الباقات")} label={tr("الباقة")} options={plans.map((p) => ({ value: p.id, label: p.name }))} />
                <SelectFilter param="sort" allLabel={SORTS.newest} label={tr("الترتيب")} options={[{ value: "balance", label: SORTS.balance }, { value: "ending", label: SORTS.ending }]} />
              </div>
            </>
          }
          footer={total > 0 && <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath={BASE_PATH} searchParams={params} noun={tr("متجر")} />}
        >
          {stores.length === 0 ? (
            filtered ? (
              <Unavailable
                icon={SearchX}
                title={tr("مفيش متاجر بالفلاتر دي")}
                action={
                  <Link href={BASE_PATH} className="text-[15px] text-primary hover:underline">
                    {tr("مسح الفلاتر")}
                  </Link>
                }
              />
            ) : (
              <Unavailable icon={Store} title={tr("مفيش متاجر لسه")} description={tr("أول ما تاجر يسجّل ويعمل متجره هيظهر هنا.")} />
            )
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-[15px]">
                  <thead>
                    <tr className={theadRow}>
                      <th className={cn(th, "ps-4")}>{tr("المتجر")}</th>
                      <th className={cn(th, "hidden lg:table-cell")}>{tr("المالك")}</th>
                      <th className={th}>{tr("الباقة")}</th>
                      <th className={th}>{tr("الاشتراك")}</th>
                      <th className={cn(th, "hidden xl:table-cell")}>{tr("النشاط")}</th>
                      <th className={cn(th, "text-end")}>{tr("الرصيد")}</th>
                      <th className={cn(th, "hidden pe-4 text-end lg:table-cell")}>{tr("اتعمل")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {stores.map((store) => (
                      <tr key={store.id} className="relative transition-colors hover:bg-muted/40">
                        <td className="py-3 ps-4">
                          <Link href={`${BASE_PATH}/${store.slug}`} className="font-medium after:absolute after:inset-0">
                            {store.name}
                          </Link>
                          <p className="font-mono text-[13px] text-muted-foreground" dir="ltr">
                            {store.slug}
                          </p>
                        </td>
                        <td className="hidden max-w-56 py-3 lg:table-cell">
                          <p className="truncate">{store.user.name ?? "—"}</p>
                          <p className="truncate text-[13px] text-muted-foreground" dir="ltr">
                            {store.user.email}
                          </p>
                        </td>
                        <td className="py-3">
                          <p>{store.plan?.name ?? "—"}</p>
                          <p className="text-[13px] text-muted-foreground">{store.billingCycle === "YEARLY" ? tr("سنوي") : tr("شهري")}</p>
                        </td>
                        <td className="py-3">
                          <StatusText tone={SUBSCRIPTION_META[store.subscriptionStatus].tone}>{SUBSCRIPTION_META[store.subscriptionStatus].label}</StatusText>
                          {store.subscriptionEndsAt && (
                            <p className="mt-1 text-[13px] text-muted-foreground">
                              {store.subscriptionEndsAt > now ? tr("ينتهي") : tr("انتهى")} {fmtRelative(store.subscriptionEndsAt, now)}
                            </p>
                          )}
                        </td>
                        <td className="hidden py-3 text-[13px] text-muted-foreground xl:table-cell">
                          {tr("{0} منتج · {1} طلب", store._count.products, store._count.orders)}
                        </td>
                        <td className="py-3 text-end font-medium tabular-nums">{fmtMoney(store.balance)}</td>
                        <td className="hidden py-3 pe-4 text-end text-muted-foreground lg:table-cell">{fmtDate(store.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-border md:hidden">
                {stores.map((store) => (
                  <li key={store.id} className="relative px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`${BASE_PATH}/${store.slug}`} className="min-w-0 font-medium after:absolute after:inset-0">
                        <span className="block truncate">{store.name}</span>
                      </Link>
                      <span className="shrink-0 font-medium tabular-nums">{fmtMoney(store.balance)}</span>
                    </div>
                    <p className="truncate text-[13px] text-muted-foreground" dir="ltr">
                      {store.user.email}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground">
                      <StatusText tone={SUBSCRIPTION_META[store.subscriptionStatus].tone}>{SUBSCRIPTION_META[store.subscriptionStatus].label}</StatusText>
                      <span>{store.plan?.name ?? tr("بدون باقة")}</span>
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
