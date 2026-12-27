import { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Cake, ChevronLeft, Gift, Star, TrendingUp, UserCircle, Users } from "lucide-react";

import { appleButton } from "@/components/saas-page";
import DashboardSectionHeader from "@/app/(merchant)/_components/main/DashboardSectionHeader";
import { GetCRMDashboardStatsAction } from "@/actions/crm/crm-analytics.actions";
import { GetUpcomingBirthdaysAction } from "@/actions/crm/customers.actions";
import { CRMStatCard } from "./_components/CRMStatCard";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatMoneyFromPiasters } from "@/lib/subscriptions";
import { CustomerStatusBadge } from "./_components/CustomerHealthBadge";
import { isEntitlementError } from "@/lib/entitlements";
import { UpgradeRequiredCard } from "@/components/entitlements/UpgradeRequiredCard";
import { intlLocale, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { getDashboardContext } from "@/lib/store/store-guard";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return {
  title: tr("إدارة العملاء — CRM"),
};
}

export default async function CRMDashboardPage() {
  await loadDashboardLocale();
  // Loyalty settings are the owner's; staff and managers only see the numbers.
  const isOwner = (await getDashboardContext())?.isOwner ?? true;
  let stats: Awaited<ReturnType<typeof GetCRMDashboardStatsAction>>;
  let birthdays: Awaited<ReturnType<typeof GetUpcomingBirthdaysAction>>;

  try {
    [stats, birthdays] = await Promise.all([
      GetCRMDashboardStatsAction(),
      GetUpcomingBirthdaysAction(14),
    ]);
  } catch (error) {
    if (isEntitlementError(error)) {
      return (
        <div className="space-y-6" dir={tdir()}>
          <DashboardSectionHeader title={tr("إدارة العملاء (CRM)")} description={tr("تتبع وفهم وطوّر علاقاتك مع عملائك")} />
          <UpgradeRequiredCard
            title={tr("إدارة العملاء (CRM)")}
            description={tr("نظام إدارة العملاء غير متاح في باقتك الحالية.")}
            requiredPlanSlug={error.requiredPlan}
          />
        </div>
      );
    }
    throw error;
  }

  return (
    <div className="space-y-6" dir={tdir()}>
      <DashboardSectionHeader
        title={tr("إدارة العملاء (CRM)")}
        description={tr("تتبع وفهم وطوّر علاقاتك مع عملائك")}
        badge={stats.totalCustomers}
        actionLabel={tr("إضافة عميل")}
        actionHref="/crm/customers"
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <CRMStatCard
          title={tr("إجمالي العملاء")}
          value={stats.totalCustomers.toLocaleString(intlLocale())}
          icon={Users}
          color="default"
        />
        <CRMStatCard
          title={tr("عملاء جدد")}
          value={stats.newThisMonth.toLocaleString(intlLocale())}
          subtitle={tr("آخر 30 يوم")}
          icon={TrendingUp}
          trend={{ value: stats.newGrowthPct, label: tr("مقارنةً بالسابق") }}
          color="blue"
        />
        <CRMStatCard
          title={tr("عملاء نشطون")}
          value={stats.activeCustomers.toLocaleString(intlLocale())}
          subtitle={tr("لديهم طلبات هذا الشهر")}
          icon={Star}
          color="green"
        />
        <CRMStatCard
          title={tr("عملاء VIP")}
          value={stats.vipCustomers.toLocaleString(intlLocale())}
          icon={UserCircle}
          color="amber"
        />
        <CRMStatCard
          title={tr("في خطر")}
          value={stats.atRiskCount.toLocaleString(intlLocale())}
          subtitle={tr("لم يشتروا منذ 90 يوم")}
          icon={AlertTriangle}
          color="red"
        />
        <CRMStatCard
          title={tr("نقاط الولاء")}
          value={stats.loyaltyStats.totalEarned.toLocaleString(intlLocale())}
          subtitle={tr("مُسترد: {0}", stats.loyaltyStats.totalRedeemed.toLocaleString(intlLocale()))}
          icon={Gift}
          color="purple"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Top Customers */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">{tr("أفضل العملاء إنفاقاً")}</CardTitle>
            <CardAction>
              <Link href="/crm/customers" className={appleButton.plain}>
                {tr("عرض الكل")}
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="p-0">
            {stats.topCustomers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users className="mb-3 size-10 text-muted-foreground/30" />
                <p className="text-[15px] text-muted-foreground">{tr("لا يوجد عملاء بعد")}</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {stats.topCustomers.map((c, i) => (
                  <div key={c.customerId ?? i} className="flex items-center gap-4 px-6 py-3.5">
                    <span className="w-5 text-center text-[15px] font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[15px] font-bold text-primary">
                      {(c.customer?.name ?? c.customer?.phone ?? tr("؟"))[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium">
                        {c.customer?.name ?? c.customer?.phone ?? tr("عميل غير معروف")}
                      </p>
                      <p className="text-[13px] text-muted-foreground">
                        {tr("{0} طلبات", c.orderCount)}
                      </p>
                    </div>
                    {c.customer?.status && (
                      <CustomerStatusBadge status={c.customer.status} />
                    )}
                    <div className="text-end ltr">
                      <p className="text-[15px] font-semibold text-primary">
                        {formatMoneyFromPiasters(c.totalSpend)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right column */}
        <div className="space-y-6">
          {/* Upcoming Birthdays */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <Cake className="size-4 text-(--sys-indigo)" />
                <CardTitle className="text-[15px] font-semibold">{tr("أعياد الميلاد القادمة")}</CardTitle>
              </div>
              {birthdays.length > 0 && (
                <Badge variant="secondary" className="text-[13px]">
                  {birthdays.length}
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {birthdays.length === 0 ? (
                <p className="text-center text-[13px] text-muted-foreground py-4">
                  {tr("لا توجد أعياد ميلاد خلال الـ 14 يوم القادمة")}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {birthdays.slice(0, 5).map((b) => (
                    <div key={b.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-(--sys-indigo)/10 text-[13px] font-bold text-(--sys-indigo)">
                          {(b.name ?? b.phone)[0]}
                        </div>
                        <div>
                          <p className="text-[13px] font-medium">{b.name ?? b.phone}</p>
                          <p className="text-[12px] text-muted-foreground">{b.phone}</p>
                        </div>
                      </div>
                      <span className="text-[12px] text-(--sys-indigo) font-medium">
                        {b.daysUntil === 0 ? tr("اليوم 🎂") : tr("{0} يوم", b.daysUntil)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Loyalty Summary */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Gift className="size-4 text-(--sys-indigo)" />
                <CardTitle className="text-[15px] font-semibold">{tr("ملخص الولاء")}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-[12px] bg-(--fill-3) px-3.5 py-2.5">
                <span className="text-[13px] text-muted-foreground">{tr("نقاط مكتسبة")}</span>
                <span className="text-[15px] font-semibold tabular-nums">
                  {stats.loyaltyStats.totalEarned.toLocaleString(intlLocale())}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[12px] bg-(--fill-3) px-3.5 py-2.5">
                <span className="text-[13px] text-muted-foreground">{tr("نقاط مستردة")}</span>
                <span className="text-[15px] font-semibold tabular-nums">
                  {stats.loyaltyStats.totalRedeemed.toLocaleString(intlLocale())}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[12px] bg-(--fill-3) px-3.5 py-2.5">
                <span className="text-[13px] text-muted-foreground">{tr("معدل الاسترداد")}</span>
                <span className="text-[15px] font-semibold tabular-nums">
                  {stats.loyaltyStats.totalEarned > 0
                    ? Math.round(
                        (stats.loyaltyStats.totalRedeemed / stats.loyaltyStats.totalEarned) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
              {isOwner && (
                <Button variant="outline" size="sm" className="w-full mt-1" asChild>
                  <Link href="/loyalty">{tr("إعدادات نظام النقاط")}</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { href: "/crm/customers", label: tr("قائمة العملاء"), icon: Users, color: "text-primary bg-primary/10" },
          { href: "/crm/segments", label: tr("الشرائح"), icon: Star, color: "text-(--sys-indigo) bg-(--sys-indigo)/10" },
          { href: "/crm/tags", label: tr("العلامات"), icon: Gift, color: "text-(--sys-orange) bg-(--sys-orange)/10" },
          { href: "/crm/analytics", label: tr("تحليلات CRM"), icon: TrendingUp, color: "text-(--sys-green) bg-(--sys-green)/10" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="apple-card apple-press flex items-center gap-3 p-4 hover:bg-card/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
              <div className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${item.color}`}>
                <item.icon className="size-4.5" />
              </div>
              <span className="text-[15px] font-medium">
                {item.label}
              </span>
              <ChevronLeft className="ms-auto size-4 shrink-0 text-(--label-3) ltr:-scale-x-100" strokeWidth={2.4} />
          </Link>
        ))}
      </div>
    </div>
  );
}
