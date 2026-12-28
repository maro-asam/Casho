import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GetPlanWithFeaturesForAdminAction } from "@/actions/admin/admin-plans.actions";
import { StatusText } from "@/components/saas-page";
import { prisma } from "@/lib/prisma";
import { REAL_STORES } from "@/lib/demo-stores/where";
import { BackLink, Panel, PanelEmpty } from "../../_components/admin-ui";
import { fmtNum, fmtRelative } from "../../_lib/format";
import { PlanFeatureMatrix } from "./_components/PlanFeatureMatrix";
import { PlanMetadataForm } from "./_components/PlanMetadataForm";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("تعديل الباقة") };
}

const AUDIT_LABELS: Record<string, string> = {
  get plan_created() { return tr("اتعملت الباقة"); },
  get plan_updated() { return tr("تعديل بيانات الباقة"); },
  get plan_feature_updated() { return tr("تعديل ميزة"); },
  get admin_plan_assigned() { return tr("الأدمن نقل متجر للباقة"); },
  get subscription_upgraded() { return tr("متجر رقّى للباقة"); },
  get subscription_downgraded() { return tr("متجر نزل للباقة"); },
  get subscription_selected() { return tr("متجر اختار الباقة"); },
};

export default async function AdminPlanEditorPage({ params }: { params: Promise<{ planId: string }> }) {
  await requireAdminPage();
  const { planId } = await params;
  const data = await GetPlanWithFeaturesForAdminAction(planId).catch(() => null);
  if (!data) notFound();
  const { plan, rows } = data;

  const [storeCount, audit] = await Promise.all([
    prisma.store.count({ where: { ...REAL_STORES, planId: plan.id } }),
    prisma.planAuditLog.findMany({
      where: { planId: plan.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, action: true, createdAt: true, actor: { select: { name: true, email: true } }, store: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <BackLink href="/admin/plans">{tr("كل الباقات")}</BackLink>

      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{plan.name}</h1>
          <StatusText tone={plan.isActive ? "success" : "neutral"}>{plan.isActive ? tr("ظاهرة") : tr("مخفية")}</StatusText>
          {!plan.pricingConfigured && <StatusText tone="warning">{tr("السعر مش مؤكد")}</StatusText>}
        </div>
        <p className="text-[15px] text-muted-foreground">
          <span className="font-mono" dir="ltr">
            {plan.key}
          </span>{" "}
          · {fmtNum(storeCount)} {tr("متجر على الباقة دي")}
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <PlanMetadataForm plan={plan} />
          <PlanFeatureMatrix planId={plan.id} rows={rows} />
        </div>
        <Panel title={tr("سجل التغييرات")} flush className="h-fit">
          {audit.length === 0 ? (
            <PanelEmpty>{tr("مفيش تغييرات مسجلة.")}</PanelEmpty>
          ) : (
            <ol className="divide-y divide-border text-[15px]">
              {audit.map((a) => (
                <li key={a.id} className="px-4 py-2.5">
                  <p className="font-medium">{AUDIT_LABELS[a.action] ?? a.action}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {a.store?.name ?? (a.actor ? (a.actor.name ?? a.actor.email) : tr("النظام"))} · {fmtRelative(a.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
