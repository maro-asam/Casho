"use client";

import { useRouter } from "next/navigation";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { Metric, SegmentedButtons } from "@/components/saas-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoneyFromPiasters } from "@/lib/subscriptions";
import { tr } from "@/lib/i18n/dashboard";

type Analytics = {
  healthDistribution: { HEALTHY: number; ACTIVE: number; AT_RISK: number; LOST: number };
  retentionRate: number;
  churnRate: number;
  repeatPurchaseRate: number;
  avgLTV: number;
  totalLTV: number;
  monthlyGrowth: { month: string; count: number }[];
  statusDistribution: { status: string; count: number }[];
  activeCurrent: number;
  activePrev: number;
  retained: number;
};

type Stats = {
  totalCustomers: number;
  newThisMonth: number;
  newGrowthPct: number;
  activeCustomers: number;
  vipCustomers: number;
  atRiskCount: number;
  loyaltyStats: { totalEarned: number; totalRedeemed: number };
  topCustomers: {
    customerId: string | null;
    totalSpend: number;
    orderCount: number;
    customer: { id: string; name: string | null; phone: string; status: string } | null;
  }[];
  growthData: { date: string; count: number }[];
};

const HEALTH_COLORS = {
  HEALTHY: "var(--sys-green)",
  ACTIVE: "var(--primary)",
  AT_RISK: "var(--sys-orange)",
  LOST: "var(--sys-red)",
};
const HEALTH_LABELS = {
  get HEALTHY() { return tr("صحي"); },
  get ACTIVE() { return tr("نشط"); },
  get AT_RISK() { return tr("في خطر"); },
  get LOST() { return tr("خامل"); },
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "var(--sys-green)",
  VIP: "var(--sys-orange)",
  INACTIVE: "var(--sys-gray)",
  BLOCKED: "var(--sys-red)",
};
const STATUS_LABELS: Record<string, string> = {
  get ACTIVE() { return tr("نشط"); },
  VIP: "VIP",
  get INACTIVE() { return tr("غير نشط"); },
  get BLOCKED() { return tr("محظور"); },
};

const PERIODS = [
  { get label() { return tr("30 يوم"); }, value: 30 },
  { get label() { return tr("60 يوم"); }, value: 60 },
  { get label() { return tr("90 يوم"); }, value: 90 },
  { get label() { return tr("سنة"); }, value: 365 },
];

export function CRMAnalyticsClient({
  analytics,
  stats,
  currentPeriod,
}: {
  analytics: Analytics;
  stats: Stats;
  currentPeriod: number;
}) {
  const router = useRouter();

  const healthPieData = Object.entries(analytics.healthDistribution)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({
      name: HEALTH_LABELS[k as keyof typeof HEALTH_LABELS],
      value: v,
      color: HEALTH_COLORS[k as keyof typeof HEALTH_COLORS],
    }));

  const statusPieData = analytics.statusDistribution
    .filter((s) => s.count > 0)
    .map((s) => ({
      name: STATUS_LABELS[s.status] ?? s.status,
      value: s.count,
      color: STATUS_COLORS[s.status] ?? "var(--sys-gray)",
    }));

  const monthLabels: Record<string, string> = {
    "01": tr("يناير"), "02": tr("فبراير"), "03": tr("مارس"), "04": tr("أبريل"),
    "05": tr("مايو"), "06": tr("يونيو"), "07": tr("يوليو"), "08": tr("أغسطس"),
    "09": tr("سبتمبر"), "10": tr("أكتوبر"), "11": tr("نوفمبر"), "12": tr("ديسمبر"),
  };

  const monthlyData = analytics.monthlyGrowth.map((m) => ({
    month: monthLabels[m.month.split("-")[1]] ?? m.month,
    عملاء: m.count,
  }));

  const dailyGrowth = stats.growthData.map((d) => ({
    date: d.date,
    عملاء: d.count,
  }));

  return (
    <div className="space-y-6">
      {/* Period selector */}
      <div className="flex items-center gap-2">
        <SegmentedButtons
          label={tr("الفترة:")}
          value={String(currentPeriod)}
          onChange={(value) => router.push(`/crm/analytics?period=${value}`)}
          options={PERIODS.map((p) => [String(p.value), p.label] as const)}
        />
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Metric
          title={tr("معدل الاحتفاظ")}
          value={`${analytics.retentionRate}%`}
          note={tr("العملاء الذين أعادوا الشراء")}
        />
        <Metric
          title={tr("معدل الفقد")}
          value={`${analytics.churnRate}%`}
          note={tr("العملاء الذين توقفوا")}
        />
        <Metric
          title={tr("معدل التكرار")}
          value={`${analytics.repeatPurchaseRate}%`}
          note={tr("العملاء بأكثر من طلب")}
        />
        <Metric
          title={tr("متوسط LTV")}
          value={formatMoneyFromPiasters(analytics.avgLTV)}
          note={tr("متوسط قيمة العميل مدى الحياة")}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Monthly Growth */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-semibold">{tr("نمو العملاء الشهري (6 أشهر)")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyData} barSize={28}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "0.5px solid var(--border)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey={tr("عملاء")} fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Daily growth last 30 days */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-semibold">{tr("عملاء جدد — آخر 30 يوم")}</CardTitle>
          </CardHeader>
          <CardContent>
            {dailyGrowth.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-[15px] text-muted-foreground">
                {tr("لا توجد بيانات كافية")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={dailyGrowth}>
                  <defs>
                    <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "0.5px solid var(--border)",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={tr("عملاء")}
                    stroke="var(--primary)"
                    strokeWidth={2}
                    fill="url(#growthGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Health Distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-semibold">{tr("توزيع صحة العملاء")}</CardTitle>
          </CardHeader>
          <CardContent>
            {healthPieData.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-[15px] text-muted-foreground">
                {tr("لا توجد بيانات")}
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="60%" height={200}>
                  <PieChart>
                    <Pie
                      data={healthPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {healthPieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "0.5px solid var(--border)",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {healthPieData.map((d) => (
                    <div key={d.name} className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-1.5">
                        <div className="size-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                        <span>{d.name}</span>
                      </div>
                      <span className="font-semibold">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-semibold">{tr("توزيع حالة العملاء")}</CardTitle>
          </CardHeader>
          <CardContent>
            {statusPieData.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-[15px] text-muted-foreground">
                {tr("لا توجد بيانات")}
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="60%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusPieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "0.5px solid var(--border)",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {statusPieData.map((d) => (
                    <div key={d.name} className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-1.5">
                        <div className="size-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                        <span>{d.name}</span>
                      </div>
                      <span className="font-semibold">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Customers Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-[15px] font-semibold">{tr("أعلى العملاء قيمةً (LTV)")}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {stats.topCustomers.length === 0 ? (
            <div className="py-10 text-center text-[15px] text-muted-foreground">
              {tr("لا توجد بيانات")}
            </div>
          ) : (
            <table className="apple-table">
              <thead>
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">#</th>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">{tr("العميل")}</th>
                  <th className="px-4 py-2.5 text-center font-medium text-muted-foreground">{tr("الطلبات")}</th>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">{tr("إجمالي الإنفاق")}</th>
                </tr>
              </thead>
              <tbody>
                {stats.topCustomers.map((c, i) => (
                  <tr key={c.customerId ?? i} className="hover:bg-muted/20">
                    <td className="font-bold text-muted-foreground">{i + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.customer?.name ?? c.customer?.phone ?? "—"}</p>
                      {c.customer?.phone && c.customer.name && (
                        <p className="text-[13px] text-muted-foreground">{c.customer.phone}</p>
                      )}
                    </td>
                    <td className="text-center">{c.orderCount}</td>
                    <td className="font-semibold text-primary">
                      {formatMoneyFromPiasters(c.totalSpend)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
