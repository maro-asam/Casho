import type { Metadata } from "next";
import Link from "next/link";
import { Globe, Hourglass, Wallet } from "lucide-react";
import { BalanceTransactionType, type DomainRegistrationStatus } from "@prisma/client";

import { requireAdminPage } from "@/lib/admin/page-guard";
import { PageHeader, StatusText } from "@/components/saas-page";
import { registrarConfigured } from "@/lib/domains/registrar";
import { getDomainSettings } from "@/lib/domains/settings";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { KpiStrip, Panel, PanelEmpty, th, theadRow } from "../_components/admin-ui";
import { fmtDate, fmtMoney, fmtNum, fmtRelative } from "../_lib/format";
import { DomainSettingsForm } from "./_components/domain-settings-form";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("الدومينات") };
}

const STATUS: Record<DomainRegistrationStatus, { label: string; tone: "success" | "warning" | "danger" | "neutral" }> = {
  ACTIVE: { get label() { return tr("شغّال"); }, tone: "success" },
  PENDING: { get label() { return tr("بيتسجّل"); }, tone: "warning" },
  FAILED: { get label() { return tr("فشل — اترجع"); }, tone: "danger" },
  EXPIRED: { get label() { return tr("خلص"); }, tone: "neutral" },
};

const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function AdminDomainsPage() {
  await requireAdminPage();
  const now = new Date();

  const [settings, grouped, money, registrations] = await Promise.all([
    getDomainSettings(),
    prisma.domainRegistration.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.balanceTransaction.groupBy({
      by: ["type"],
      where: { type: { in: [BalanceTransactionType.DOMAIN_CHARGE, BalanceTransactionType.DOMAIN_REFUND] } },
      _sum: { amount: true },
    }),
    prisma.domainRegistration.findMany({
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: {
        id: true,
        domain: true,
        status: true,
        pricePaid: true,
        costUsdCents: true,
        renewalCostUsdCents: true,
        autoRenew: true,
        expiresAt: true,
        lastError: true,
        renewalOrderId: true,
        updatedAt: true,
        store: { select: { name: true, slug: true } },
      },
    }),
  ]);

  const count = (s: DomainRegistrationStatus) => grouped.find((g) => g.status === s)?._count._all ?? 0;
  const sum = (t: BalanceTransactionType) => money.find((m) => m.type === t)?._sum.amount ?? 0;
  // Charges are stored negative, refunds positive. `|| 0` keeps an empty ledger from showing "-0".
  const net = -sum(BalanceTransactionType.DOMAIN_CHARGE) - sum(BalanceTransactionType.DOMAIN_REFUND) || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr("الدومينات")}
        description={tr("التجار بيشتروا دومينات من Vercel بالجنيه من رصيدهم. التسجيل على حساب Vercel بتاع كاشو، والتجديد بيتخصم من رصيد التاجر قبل ما الدومين يخلص بشهر.")}
      />

      <KpiStrip
        items={[
          { label: tr("دومينات شغّالة"), value: fmtNum(count("ACTIVE")), icon: Globe },
          { label: tr("بتتسجّل دلوقتي"), value: fmtNum(count("PENDING")), icon: Hourglass },
          {
            label: tr("صافي المدفوع من التجار"),
            value: fmtMoney(net),
            hint: tr("شراء + تجديد − مرتجع"),
            icon: Wallet,
            href: "/admin/transactions?type=DOMAIN_CHARGE",
          },
        ]}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <DomainSettingsForm
          registrarReady={registrarConfigured}
          initial={{ enabled: settings.enabled, usdRate: settings.usdRate, markupBps: settings.markupBps, registrant: settings.registrant }}
        />

        <Panel title={tr("آخر الدومينات")} description={tr("أحدث ٥٠ عملية. السعر بالدولار هو اللي Vercel بتاخده.")} flush>
          {registrations.length === 0 ? (
            <PanelEmpty>{tr("لسه محدش اشترى دومين.")}</PanelEmpty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[15px]">
                <thead>
                  <tr className={theadRow}>
                    <th className={cn(th, "ps-5")}>{tr("الدومين")}</th>
                    <th className={th}>{tr("الحالة")}</th>
                    <th className={cn(th, "text-end")}>{tr("المدفوع")}</th>
                    <th className={cn(th, "pe-5")}>{tr("بيخلص")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {registrations.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td className="py-3 ps-5">
                        <p className="font-medium" dir="ltr">
                          {r.domain}
                        </p>
                        <Link href={`/admin/stores/${r.store.slug}`} className="text-[13px] text-muted-foreground hover:underline">
                          {r.store.name}
                        </Link>
                      </td>
                      <td className="py-3">
                        <StatusText tone={STATUS[r.status].tone}>{STATUS[r.status].label}</StatusText>
                        {r.renewalOrderId && <p className="mt-1 text-[13px] text-muted-foreground">{tr("تجديد شغّال")}</p>}
                        {r.lastError && r.status !== "ACTIVE" && (
                          <p className="mt-1 max-w-40 truncate font-mono text-[13px] text-muted-foreground" dir="ltr" title={r.lastError}>
                            {r.lastError}
                          </p>
                        )}
                      </td>
                      <td className="py-3 text-end tabular-nums">
                        <p className="font-semibold">{fmtMoney(r.pricePaid)}</p>
                        <p className="text-[13px] text-muted-foreground" dir="ltr">
                          {usd(r.costUsdCents)} · renew {usd(r.renewalCostUsdCents)}
                        </p>
                      </td>
                      <td className="py-3 pe-5">
                        <p>{fmtDate(r.expiresAt)}</p>
                        <p className="text-[13px] text-muted-foreground">
                          {r.status === "ACTIVE" ? (r.autoRenew ? tr("تجديد تلقائي") : tr("التجديد مقفول")) : fmtRelative(r.updatedAt, now)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
