import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, ShieldAlert } from "lucide-react";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  ListCard,
  Unavailable,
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
import { SECURITY_EVENT_META, deviceLabel, fmtDateTime, fmtNum, securityEventMeta } from "../_lib/format";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("سجل الأمان") };
}

const PAGE_SIZE = 40;
const BASE_PATH = "/admin/security";
const DAY = 86_400_000;

export default async function AdminSecurityPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await requireAdminPage();
  const params = await searchParams;
  const q = readParam(params, "q");
  const eventParam = readParam(params, "event");
  const event = eventParam && eventParam in SECURITY_EVENT_META ? eventParam : undefined;

  const where: Prisma.SecurityLogWhereInput = {
    ...(event && { event }),
    ...(q && {
      OR: [
        { ipAddress: { contains: q } },
        { user: { email: { contains: q, mode: "insensitive" } } },
        { user: { name: { contains: q, mode: "insensitive" } } },
      ],
    }),
  };

  const since24h = new Date(new Date().getTime() - DAY);
  const [total, failures24h, blocked24h, logins24h, topFailingIps] = await Promise.all([
    prisma.securityLog.count({ where }),
    prisma.loginAttempt.count({ where: { success: false, createdAt: { gte: since24h } } }),
    prisma.securityLog.count({ where: { event: { in: ["LOGIN_BLOCKED", "ACCOUNT_LOCKED"] }, createdAt: { gte: since24h } } }),
    prisma.loginAttempt.count({ where: { success: true, createdAt: { gte: since24h } } }),
    prisma.loginAttempt.groupBy({
      by: ["ipAddress"],
      where: { success: false, createdAt: { gte: since24h }, ipAddress: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { ipAddress: "desc" } },
      take: 1,
    }),
  ]);
  const page = Math.min(readPage(params), Math.max(1, Math.ceil(total / PAGE_SIZE)));

  const logs = await prisma.securityLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: { id: true, event: true, ipAddress: true, userAgent: true, createdAt: true, user: { select: { id: true, name: true, email: true } } },
  });

  const topIp = topFailingIps[0];
  const filtered = !!(q || event);

  return (
    <div className="space-y-6">
      <PageHeader title={tr("سجل الأمان")} description={tr("عمليات الدخول والخروج وتغييرات الحسابات على المنصة كلها. مفيد لما حد يبلّغ عن حسابه.")} />

      <KpiStrip
        items={[
          { label: tr("دخول ناجح (٢٤ ساعة)"), value: fmtNum(logins24h) },
          { label: tr("محاولات فاشلة (٢٤ ساعة)"), value: fmtNum(failures24h), href: `${BASE_PATH}?event=LOGIN_FAILURE` },
          { label: tr("حظر وقفل حسابات (٢٤ ساعة)"), value: fmtNum(blocked24h), href: `${BASE_PATH}?event=LOGIN_BLOCKED` },
          {
            label: tr("أكتر IP فشل (٢٤ ساعة)"),
            value: topIp?.ipAddress ? <span dir="ltr" className="font-mono text-lg">{topIp.ipAddress}</span> : "—",
            hint: topIp ? tr("{0} محاولة فاشلة", fmtNum(topIp._count._all)) : tr("مفيش محاولات فاشلة"),
            href: topIp?.ipAddress ? `${BASE_PATH}?q=${encodeURIComponent(topIp.ipAddress)}` : undefined,
          },
        ]}
      />

      <ListCard
        toolbar={
          <>
            <SearchInput placeholder={tr("ابحث بالبريد أو الاسم أو الـ IP")} />
            <SelectFilter
              param="event"
              allLabel={tr("كل الأحداث")}
              label={tr("الحدث")}
              className="sm:w-52"
              options={Object.entries(SECURITY_EVENT_META).map(([value, meta]) => ({ value, label: meta.label }))}
            />
          </>
        }
        footer={total > 0 && <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath={BASE_PATH} searchParams={params} noun={tr("حدث")} />}
      >
        {logs.length === 0 ? (
          filtered ? (
            <Unavailable
              icon={SearchX}
              title={tr("مفيش أحداث بالفلاتر دي")}
              action={
                <Link href={BASE_PATH} className="text-[15px] text-primary hover:underline">
                  {tr("مسح الفلاتر")}
                </Link>
              }
            />
          ) : (
            <Unavailable icon={ShieldAlert} title={tr("السجل فاضي")} />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[15px]">
              <thead>
                <tr className={theadRow}>
                  <th className={cn(th, "ps-4")}>{tr("الحدث")}</th>
                  <th className={th}>{tr("المستخدم")}</th>
                  <th className={cn(th, "hidden md:table-cell")}>{tr("الـ IP")}</th>
                  <th className={cn(th, "hidden lg:table-cell")}>{tr("الجهاز")}</th>
                  <th className={cn(th, "pe-4 text-end")}>{tr("الوقت")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => {
                  const meta = securityEventMeta(log.event);
                  return (
                    <tr key={log.id} className="transition-colors hover:bg-muted/40">
                      <td className="py-3 ps-4">
                        <StatusText tone={meta.tone}>{meta.label}</StatusText>
                      </td>
                      <td className="max-w-60 py-3">
                        {log.user ? (
                          <Link href={`/admin/users/${log.user.id}`} className="block truncate hover:underline" dir="ltr">
                            <span className="block text-start">{log.user.email}</span>
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="hidden py-3 font-mono text-[13px] md:table-cell" dir="ltr">
                        <span className="block text-start">{log.ipAddress ?? "—"}</span>
                      </td>
                      <td className="hidden py-3 text-[13px] text-muted-foreground lg:table-cell">{deviceLabel(log.userAgent)}</td>
                      <td className="py-3 pe-4 text-end text-[13px] text-muted-foreground">{fmtDateTime(log.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </ListCard>
    </div>
  );
}
