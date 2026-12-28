import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, Users } from "lucide-react";
import { Prisma, UserRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { REAL_USERS } from "@/lib/demo-stores/where";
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
import { ROLE_META, fmtDate, fmtRelative, pickEnum } from "../_lib/format";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { tr, bilingual } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("المستخدمين") };
}

const PAGE_SIZE = 25;
const BASE_PATH = "/admin/users";
const STORE_FILTER = { get with() { return tr("عنده متجر"); }, get without() { return tr("من غير متجر"); }, get unverified() { return tr("بريد مش متأكد"); } } as const;

export default async function AdminUsersPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await requireAdminPage();
  const params = await searchParams;
  const q = readParam(params, "q");
  const role = pickEnum(UserRole, readParam(params, "role"));
  const facetParam = readParam(params, "has");
  const facet = facetParam && facetParam in STORE_FILTER ? (facetParam as keyof typeof STORE_FILTER) : undefined;

  const baseWhere: Prisma.UserWhereInput = {
    ...REAL_USERS,
    ...(facet === "with" && { stores: { some: {} } }),
    ...(facet === "without" && { stores: { none: {} } }),
    ...(facet === "unverified" && { emailVerified: false }),
    ...(q && {
      OR: [
        { email: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { phone_number: { contains: q } },
        { stores: { some: { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] } } },
      ],
    }),
  };
  const where = { ...baseWhere, ...(role && { role }) };

  const [grouped, total] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], where: baseWhere, _count: { _all: true } }),
    prisma.user.count({ where }),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g.role, g._count._all])) as Partial<Record<UserRole, number>>;
  const page = Math.min(readPage(params), Math.max(1, Math.ceil(total / PAGE_SIZE)));

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      name: true,
      email: true,
      phone_number: true,
      role: true,
      emailVerified: true,
      googleId: true,
      createdAt: true,
      stores: { select: { name: true, slug: true }, take: 2, orderBy: { createdAt: "asc" } },
      _count: { select: { stores: true } },
      sessions: { select: { lastUsedAt: true }, orderBy: { lastUsedAt: "desc" }, take: 1 },
    },
  });

  const now = new Date();
  const filtered = !!(q || role || facet);

  return (
    <div className="space-y-6">
      <PageHeader title={tr("المستخدمين")} description={tr("كل الحسابات على المنصة: تجار، أدمن، ومندوبين. افتح الحساب عشان تشوف جلساته ونشاطه.")} />

      <div className="space-y-4">
        <Segmented
          label={tr("الدور")}
          param="role"
          basePath={BASE_PATH}
          searchParams={params}
          segments={[
            { label: tr("الكل"), count: grouped.reduce((s, g) => s + g._count._all, 0) },
            ...(Object.keys(ROLE_META) as UserRole[]).map((r) => ({ label: ROLE_META[r].label, value: r, count: counts[r] ?? 0 })),
          ]}
        />

        <ListCard
          toolbar={
            <>
              <SearchInput placeholder={tr("ابحث بالاسم أو البريد أو الموبايل أو المتجر")} className="sm:max-w-sm" />
              <SelectFilter param="has" allLabel={tr("كل الحسابات")} label={tr("فلتر الحساب")} options={Object.entries(STORE_FILTER).map(([value, label]) => ({ value, label }))} />
            </>
          }
          footer={total > 0 && <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath={BASE_PATH} searchParams={params} noun={tr("مستخدم")} />}
        >
          {users.length === 0 ? (
            filtered ? (
              <Unavailable
                icon={SearchX}
                title={tr("مفيش مستخدمين بالفلاتر دي")}
                action={
                  <Link href={BASE_PATH} className="text-[15px] text-primary hover:underline">
                    {tr("مسح الفلاتر")}
                  </Link>
                }
              />
            ) : (
              <Unavailable icon={Users} title={tr("مفيش مستخدمين لسه")} />
            )
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-[15px]">
                  <thead>
                    <tr className={theadRow}>
                      <th className={cn(th, "ps-4")}>{tr("المستخدم")}</th>
                      <th className={cn(th, "hidden lg:table-cell")}>{tr("الموبايل")}</th>
                      <th className={th}>{tr("الدور")}</th>
                      <th className={th}>{tr("المتاجر")}</th>
                      <th className={cn(th, "hidden xl:table-cell")}>{tr("آخر نشاط")}</th>
                      <th className={cn(th, "pe-4 text-end")}>{bilingual({ ar: "سجّل", en: "Joined" })}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {users.map((u) => (
                      <tr key={u.id} className="relative transition-colors hover:bg-muted/40">
                        <td className="max-w-72 py-3 ps-4">
                          <Link href={`${BASE_PATH}/${u.id}`} className="block truncate font-medium after:absolute after:inset-0">
                            {u.name ?? tr("بدون اسم")}
                          </Link>
                          <p className="truncate text-[13px] text-muted-foreground" dir="ltr">
                            {u.email}
                            {!u.emailVerified && <span className="ms-1 text-(--sys-orange)">{tr("• غير متأكد")}</span>}
                          </p>
                        </td>
                        <td className="hidden py-3 text-muted-foreground lg:table-cell" dir="ltr">
                          <span className="block text-start">{u.phone_number ?? "—"}</span>
                        </td>
                        <td className="py-3">
                          <StatusText tone={ROLE_META[u.role].tone}>{ROLE_META[u.role].label}</StatusText>
                        </td>
                        <td className="max-w-48 py-3">
                          {u.stores.length === 0 ? (
                            <span className="text-muted-foreground">—</span>
                          ) : (
                            <span className="block truncate">
                              {u.stores[0].name}
                              {u._count.stores > 1 && <span className="text-[13px] text-muted-foreground"> +{u._count.stores - 1}</span>}
                            </span>
                          )}
                        </td>
                        <td className="hidden py-3 text-muted-foreground xl:table-cell">{u.sessions[0] ? fmtRelative(u.sessions[0].lastUsedAt, now) : "—"}</td>
                        <td className="py-3 pe-4 text-end text-muted-foreground">{fmtDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-border md:hidden">
                {users.map((u) => (
                  <li key={u.id} className="relative px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`${BASE_PATH}/${u.id}`} className="min-w-0 truncate font-medium after:absolute after:inset-0">
                        {u.name ?? tr("بدون اسم")}
                      </Link>
                      <StatusText tone={ROLE_META[u.role].tone}>{ROLE_META[u.role].label}</StatusText>
                    </div>
                    <p className="truncate text-[13px] text-muted-foreground" dir="ltr">
                      {u.email}
                    </p>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      {tr("{0} · سجّل {1}", u.stores[0]?.name ?? tr("من غير متجر"), fmtDate(u.createdAt))}
                    </p>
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
