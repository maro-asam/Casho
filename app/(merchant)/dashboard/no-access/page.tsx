import type { Metadata } from "next";
import { ShieldOff } from "lucide-react";

import { Unavailable } from "@/components/saas-page";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("مفيش صلاحيات") };
}

/** Where a team member lands when none of their permissions opens a page (dashboardHome). */
export default async function NoAccessPage() {
  await loadDashboardLocale();
  return (
    <div className="apple-card" dir={tdir()}>
      <Unavailable
        icon={ShieldOff}
        title={tr("حسابك لسه ملوش صلاحيات")}
        description={tr("صاحب المتجر محددلكش أي صفحة تشتغل فيها. كلّمه يديك الصلاحيات اللي محتاجها من صفحة الفريق.")}
      />
    </div>
  );
}
