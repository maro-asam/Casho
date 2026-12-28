import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, FlaskConical, SearchX } from "lucide-react";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { DEMO_STORES } from "@/lib/demo-stores/where";
import { THEME_CATALOG } from "@/lib/themes-catalog/catalog";
import { storePublicUrl } from "@/helpers/BuildStoreURL";
import { ListCard, PageHeader, Pager, SearchInput, StatusText, Unavailable, readPage, readParam, type SearchParamsRecord } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { bilingual, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { th, theadRow } from "../_components/admin-ui";
import { SUBSCRIPTION_META, fmtDate, fmtRelative } from "../_lib/format";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("متاجر تجريبية") };
}

const PAGE_SIZE = 30;
const BASE_PATH = "/admin/demo-stores";

export default async function AdminDemoStoresPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await requireAdminPage();
  const params = await searchParams;
  const q = readParam(params, "q");

  const where: Prisma.StoreWhereInput = {
    ...DEMO_STORES,
    ...(q && { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] }),
  };
  const total = await prisma.store.count({ where });
  const page = Math.min(readPage(params), Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const rows = await prisma.store.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      name: true,
      slug: true,
      customDomain: true,
      customDomainStatus: true,
      subscriptionStatus: true,
      subscriptionEndsAt: true,
      createdAt: true,
      settings: { select: { themeId: true, themeConfig: true } },
      _count: { select: { orders: true, products: true } },
    },
  });

  const now = new Date();
  const stores = rows.map((store) => {
    const presetId = (store.settings?.themeConfig as { presetId?: string } | null)?.presetId ?? store.settings?.themeId;
    const theme = THEME_CATALOG.find((t) => t.id === presetId);
    return {
      ...store,
      url: storePublicUrl(store),
      theme: theme ? bilingual(theme.name) : (presetId ?? "—"),
      // The example linked from casho.store/themes: closing it hides that link.
      onThemesPage: THEME_CATALOG.some((t) => t.demo === store.slug),
      meta: SUBSCRIPTION_META[store.subscriptionStatus],
      ends: store.subscriptionEndsAt && `${store.subscriptionEndsAt > now ? tr("ينتهي") : tr("انتهى")} ${fmtRelative(store.subscriptionEndsAt, now)}`,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr("متاجر تجريبية")}
        description={tr("متاجر كاشو اللي بتعرض الثيمات. مش محسوبة مع المتاجر والمستخدمين والطلبات ولا في أرقام النظرة العامة.")}
      />

      <ListCard
        toolbar={<SearchInput placeholder={tr("ابحث باسم المتجر أو الرابط")} className="sm:max-w-sm" />}
        footer={total > 0 && <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath={BASE_PATH} searchParams={params} noun={tr("متجر")} />}
      >
        {stores.length === 0 ? (
          q ? (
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
            <Unavailable icon={FlaskConical} title={tr("مفيش متاجر تجريبية")} />
          )
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-[15px]">
                <thead>
                  <tr className={theadRow}>
                    <th className={cn(th, "ps-4")}>{tr("المتجر")}</th>
                    <th className={th}>{tr("الثيم")}</th>
                    <th className={th}>{tr("الاشتراك")}</th>
                    <th className={cn(th, "hidden lg:table-cell")}>{tr("النشاط")}</th>
                    <th className={cn(th, "hidden lg:table-cell")}>{tr("اتعمل")}</th>
                    <th className={cn(th, "pe-4")}>
                      <span className="sr-only">{tr("زيارة المتجر")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stores.map((store) => (
                    <tr key={store.id} className="relative transition-colors hover:bg-muted/40">
                      <td className="py-3 ps-4">
                        <Link href={`/admin/stores/${store.slug}`} className="font-medium after:absolute after:inset-0">
                          {store.name}
                        </Link>
                        <p className="font-mono text-[13px] text-muted-foreground">
                          <span dir="ltr">{store.slug}</span>
                        </p>
                      </td>
                      <td className="py-3">
                        <p>{store.theme}</p>
                        {store.onThemesPage && <p className="text-[13px] text-muted-foreground">{tr("ظاهر في صفحة الثيمات")}</p>}
                      </td>
                      <td className="py-3">
                        <StatusText tone={store.meta.tone}>{store.meta.label}</StatusText>
                        {store.ends && <p className="mt-1 text-[13px] text-muted-foreground">{store.ends}</p>}
                      </td>
                      <td className="hidden py-3 text-[13px] text-muted-foreground lg:table-cell">
                        {tr("{0} منتج · {1} طلب", store._count.products, store._count.orders)}
                      </td>
                      <td className="hidden py-3 text-muted-foreground lg:table-cell">{fmtDate(store.createdAt)}</td>
                      <td className="py-3 pe-4 text-end">
                        <VisitLink url={store.url} name={store.name} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {stores.map((store) => (
                <li key={store.id} className="relative flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <Link href={`/admin/stores/${store.slug}`} className="block truncate font-medium after:absolute after:inset-0">
                      {store.name}
                    </Link>
                    <p className="truncate text-[13px] text-muted-foreground">{store.theme}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
                      <StatusText tone={store.meta.tone}>{store.meta.label}</StatusText>
                      {store.ends && <span>{store.ends}</span>}
                    </div>
                  </div>
                  <VisitLink url={store.url} name={store.name} />
                </li>
              ))}
            </ul>
          </>
        )}
      </ListCard>
    </div>
  );
}

function VisitLink({ url, name }: { url: string; name: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={`${tr("زيارة المتجر")}: ${name}`}
      className="relative z-10 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-primary hover:bg-muted"
    >
      <ExternalLink className="size-4" />
    </a>
  );
}
