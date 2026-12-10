import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { LargeTitle } from "@/components/saas-page";
import { requireAnalyticsViewer } from "@/lib/analytics/access";
import { AnalyticsNav } from "./_components/analytics-nav";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import "./analytics.css";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("مركز التحليلات") };
}

export default async function AnalyticsLayout({ children }: { children: ReactNode }) {
  const viewer = await requireAnalyticsViewer();
  return (
    <div className="analytics-ui space-y-6">
      <LargeTitle
        title={tr("مركز التحليلات")}
        subtitle={
          viewer.mediaBuyer
            ? tr("زوار موقع كاشو ولوحة التاجر: منين جايين، بيعملوا إيه، وفين بيقفوا. بيانات حقيقية من كاشو نفسها، من غير أدوات خارجية.")
            : tr("زوار كاشو ومتاجر التجار: منين جايين، بيعملوا إيه، وفين بيقفوا. بيانات حقيقية من كاشو نفسها، من غير أدوات خارجية.")
        }
      />
      <Suspense fallback={<div className="h-[42px]" />}>
        <AnalyticsNav mediaBuyer={viewer.mediaBuyer} />
      </Suspense>
      {children}
    </div>
  );
}
