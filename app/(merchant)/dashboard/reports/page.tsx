import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, Download } from "lucide-react";

import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { getDashboardContext } from "@/lib/store/store-guard";
import { can, canAny, type MemberPermission } from "@/lib/store/permissions";
import { LargeTitle, Segmented, Unavailable, appleButton, readParam, type SearchParamsRecord } from "@/components/saas-page";
import { BranchSwitcher } from "@/components/branch/BranchSwitcher";
import { requireBranchScope } from "@/lib/store/branch-context";
import { ALL_BRANCHES } from "@/lib/store/branch-access";
import { cairoDayKey, parseRange } from "./_lib/range";
import { getReportsData } from "./_lib/reports-data";
import { withoutCosts } from "./_lib/redact";
import type { ReportTab } from "./_lib/types";
import { RangePicker } from "./_components/range-picker";
import { TabCoupons } from "./_components/tab-coupons";
import { TabCustomers } from "./_components/tab-customers";
import { TabInventory } from "./_components/tab-inventory";
import { TabOverview } from "./_components/tab-overview";
import { loadExpenseTotals, recordDueRecurringExpenses } from "@/lib/expenses/server";
import { TabPos } from "./_components/tab-pos";
import { PRODUCT_SORTS, PROFIT_SORTS, TabProducts, type ProductSort } from "./_components/tab-products";
import { TabSales } from "./_components/tab-sales";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

const BASE_PATH = "/reports";
/** Any one of these opens the reports; each tab then asks for its own. */
const REPORT_PERMISSIONS: MemberPermission[] = ["dashboard.sales", "dashboard.analytics", "finance.revenue"];
const TABS: { value: ReportTab; label: string; permission: MemberPermission }[] = [
  { value: "overview", permission: "finance.revenue", get label() { return tr("نظرة عامة"); } },
  { value: "sales", permission: "dashboard.sales", get label() { return tr("المبيعات"); } },
  { value: "products", permission: "dashboard.sales", get label() { return tr("المنتجات"); } },
  { value: "customers", permission: "dashboard.analytics", get label() { return tr("العملاء"); } },
  { value: "inventory", permission: "dashboard.analytics", get label() { return tr("المخزون"); } },
  { value: "pos", permission: "dashboard.sales", get label() { return tr("الكاشير"); } },
  { value: "coupons", permission: "dashboard.analytics", get label() { return tr("أكواد الخصم"); } },
];

export default async function ReportsPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  await requireUserId();

  const ctx = await getDashboardContext();
  if (!ctx || !canAny(ctx, REPORT_PERMISSIONS)) redirect("/");
  const showProfit = can(ctx, "finance.profit");

  const range = parseRange({
    range: readParam(params, "range"),
    from: readParam(params, "from"),
    to: readParam(params, "to"),
    period: readParam(params, "period"),
  });
  // The branch comes from the link, never from the branch remembered for the
  // POS: reports always open on every branch (online orders included).
  const { scope, branches } = await requireBranchScope(REPORT_PERMISSIONS, readParam(params, "branch") ?? ALL_BRANCHES);
  const fullData = await getReportsData(ctx.storeId, range, scope.branchIds);
  const data = showProfit ? fullData : withoutCosts(fullData);
  // Net profit: the period's store expenses, for whoever may see profit.
  if (showProfit) await recordDueRecurringExpenses(ctx.storeId);
  const expenses = showProfit ? await loadExpenseTotals(ctx.storeId, scope.branchIds, range) : null;
  const multiBranch = branches.length > 1;

  const rawTab = readParam(params, "tab");
  const tabs = TABS.filter((t) => can(ctx, t.permission) && (t.value !== "pos" || data.pos));
  // The first tab the member may open is the default (the one without ?tab=).
  const defaultTab = tabs[0]?.value ?? "overview";
  const tab: ReportTab = tabs.some((t) => t.value === rawTab) ? (rawTab as ReportTab) : defaultTab;
  const rawSort = readParam(params, "sort");
  const sort: ProductSort =
    PRODUCT_SORTS.includes(rawSort as ProductSort) && (showProfit || !PROFIT_SORTS.includes(rawSort as ProductSort))
      ? (rawSort as ProductSort)
      : "sales";
  const canExport = can(ctx, "finance.reports");

  const exportQuery = new URLSearchParams({ range: range.preset, branch: scope.branch?.id ?? "all" });
  if (range.preset === "custom") {
    exportQuery.set("from", range.fromKey);
    exportQuery.set("to", range.toKey);
  }

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        title={tr("التقارير")}
        subtitle={
          <>
            {multiBranch && <span className="text-foreground">{scope.branch ? scope.branch.name : tr("كل الفروع")} · </span>}
            {data.range.label}
            <span className="text-(--label-3)">{" "}{tr("· مقارنة بـ {0}", data.range.previousLabel)}</span>
          </>
        }
        actions={
          <>
            <BranchSwitcher
              branches={branches}
              value={scope.branch?.id ?? "all"}
              allowAll
              param="branch"
              className="h-11 rounded-full border-0 bg-card px-4 text-[15px] font-normal shadow-none"
            />
            {data.hasEverSold && canExport && (
              <a href={`/api/export/reports?${exportQuery}`} download className={appleButton.gray}>
                <Download className="size-4 text-muted-foreground" />
                Excel
              </a>
            )}
          </>
        }
      >
        {scope.branch && multiBranch && (
          <p className="text-[13px] text-muted-foreground">{tr("مبيعات الكاشير في الفرع ده بس — طلبات المتجر الأونلاين بتظهر في «كل الفروع».")}</p>
        )}
      </LargeTitle>

      {!data.hasEverSold ? (
        <div className="apple-card">
          <Unavailable
            icon={BarChart3}
            title={tr("التقارير هتظهر مع أول طلب")}
            description={tr("أول ما يوصلك طلب من المتجر أو تبيع من الكاشير، هتلاقي هنا المبيعات والأرباح والعملاء والمخزون بالتفصيل.")}
            action={
              can(ctx, "pos.access") ? (
                <Link href="/pos" className={`${appleButton.filled} h-9 px-4`}>
                  {tr("افتح الكاشير")}
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          {/* Filters in one row above the content: section on one side, period on the other. */}
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <Segmented
              label={tr("أقسام التقارير")}
              param="tab"
              basePath={BASE_PATH}
              searchParams={params}
              segments={tabs.map((t) => ({ label: t.label, value: t.value === defaultTab ? undefined : t.value }))}
            />
            <RangePicker preset={range.preset} fromKey={range.fromKey} toKey={range.toKey} todayKey={cairoDayKey(new Date())} />
          </div>

          {tab === "overview" && <TabOverview data={data} showProfit={showProfit} expenses={expenses} />}
          {tab === "sales" && <TabSales data={data} />}
          {tab === "products" && <TabProducts data={data} sort={sort} params={params} showProfit={showProfit} />}
          {tab === "customers" && <TabCustomers data={data} />}
          {tab === "inventory" && <TabInventory data={data} showProfit={showProfit} />}
          {tab === "pos" && data.pos && <TabPos pos={data.pos} />}
          {tab === "coupons" && <TabCoupons data={data} canCreate={can(ctx, "discounts.create")} />}
        </>
      )}
    </div>
  );
}
