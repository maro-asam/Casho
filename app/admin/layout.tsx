import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPanelUser } from "@/lib/admin/page-guard";
import { tr } from "@/lib/i18n/dashboard";
import DashboardI18nProvider from "@/lib/i18n/dashboard/provider";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { isMediaBuyer } from "@/lib/admin/panel-roles";
import { prisma } from "@/lib/prisma";
import { countUnseenStores } from "@/lib/admin/new-stores";
import { isLeadAdminRole } from "@/lib/leads/access";
import { countLeadAttention } from "@/lib/leads/queries";
import AdminShell from "./_components/admin-shell";
import { TeamTrafficMarker } from "@/components/analytics/TeamTrafficMarker";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return {
    title: { default: tr("لوحة الإدارة — كاشو"), template: tr("%s — إدارة كاشو") },
    robots: { index: false, follow: false },
  };
}

/**
 * Who gets the shell: admins, and media buyers (Analytics Center only — see
 * lib/admin/panel-roles.ts). This layout doesn't re-render on client navigation,
 * so it isn't what keeps a media buyer out of the rest: every page checks itself.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getPanelUser(); // signed out → /login
  if (!admin) notFound(); // signed in but not staff: don't reveal the panel exists
  // The same language the user picked in the merchant dashboard (User.locale).
  const locale = await loadDashboardLocale();

  if (isMediaBuyer(admin.role)) {
    const viewer = await prisma.user.findUnique({ where: { id: admin.id }, select: { id: true, name: true, email: true, role: true } });
    return (
      <DashboardI18nProvider locale={locale}>
        <AdminShell viewer={viewer ?? { ...admin, name: null }} badges={{}} analyticsOnly>
          <TeamTrafficMarker rootDomain={process.env.ROOT_DOMAIN || "casho.store"} />
          {children}
        </AdminShell>
      </DashboardI18nProvider>
    );
  }

  // Queue sizes for the sidebar badges — the work waiting on an admin — plus stores new since the last visit.
  const [viewer, stores, topups, services, support, sharks, sales, leads] = await Promise.all([
    prisma.user.findUnique({ where: { id: admin.id }, select: { id: true, name: true, email: true, role: true } }),
    countUnseenStores(),
    prisma.topupRequest.count({ where: { status: "PENDING" } }),
    prisma.serviceRequest.count({ where: { status: "PENDING" } }),
    prisma.supportRequest.count({ where: { status: "PENDING" } }),
    // A badge must never take the whole panel down (e.g. code deployed before its migration).
    prisma.sharksApplication.count({ where: { status: "SUBMITTED" } }).catch(() => 0),
    prisma.salesWithdrawalRequest.count({ where: { status: "PENDING" } }).catch(() => 0),
    // Leads (super admins): ambiguous conversion matches, leads stuck with a disabled rep, the admins' own overdue follow-ups.
    isLeadAdminRole(admin.role) ? countLeadAttention().then((c) => c.total).catch(() => 0) : 0,
  ]);

  return (
    <DashboardI18nProvider locale={locale}>
      <AdminShell viewer={viewer ?? { ...admin, name: null }} badges={{ stores, topups, services, support, sharks, sales, leads }}>
        {/* Staff browsers are left out of the Analytics Center's numbers. */}
        <TeamTrafficMarker rootDomain={process.env.ROOT_DOMAIN || "casho.store"} />
        {children}
      </AdminShell>
    </DashboardI18nProvider>
  );
}
