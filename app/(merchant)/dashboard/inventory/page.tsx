import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeftRight, Box, ClipboardList, Package, PackageSearch, ShoppingCart, TrendingUp, Truck, Users, Warehouse, Zap } from "lucide-react";
import { appleButton, LargeTitle, Metric, Tag } from "@/components/saas-page";
import { GetInventoryOverviewAction, GetRestockRecommendations } from "@/actions/inventory/overview.actions";
import { StockMovementBadge } from "./_components/StockMovementBadge";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { dashboardStoreWhere } from "@/lib/store/store-guard";
import { hasFeature, checkLimit, FEATURE_KEYS } from "@/lib/entitlements";
import { UpgradeRequiredCard } from "@/components/entitlements/UpgradeRequiredCard";
import { intlLocale, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

function formatCurrency(egp: number) {
  return new Intl.NumberFormat(intlLocale(), { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(egp);
}

async function OverviewCards() {
  const data = await GetInventoryOverviewAction();

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      <Metric
        title={tr("إجمالي المنتجات")}
        value={data.totalProducts.toLocaleString(intlLocale())}
        icon={Package}
        note={tr("المنتجات النشطة")}
      />
      <Metric
        title={tr("إجمالي المخزون")}
        value={data.totalStock.toLocaleString(intlLocale())}
        icon={Warehouse}
        note={tr("وحدة في المخزون")}
      />
      {data.showCosts && (
        <Metric
          title={tr("قيمة المخزون")}
          value={formatCurrency(data.inventoryValue)}
          icon={TrendingUp}
          tone="success"
          note={tr("بسعر التكلفة")}
        />
      )}
      <Metric
        title={tr("الإيرادات المتوقعة")}
        value={formatCurrency(data.potentialRevenue)}
        icon={TrendingUp}
        tone="info"
        note={data.showCosts ? tr("ربح متوقع: {0}", formatCurrency(data.expectedProfit)) : tr("بسعر البيع")}
      />
      <Metric
        title={tr("منخفض المخزون")}
        value={data.lowStockCount.toLocaleString(intlLocale())}
        icon={AlertTriangle}
        tone="warning"
        note={tr("منتج يحتاج إعادة طلب")}
      />
      <Metric
        title={tr("نفد المخزون")}
        value={data.outOfStockCount.toLocaleString(intlLocale())}
        icon={PackageSearch}
        tone="danger"
        note={tr("منتج غير متاح")}
      />
      <Metric
        title={tr("الموردون")}
        value={data.supplierCount.toLocaleString(intlLocale())}
        icon={Users}
        note={tr("مورد نشط")}
      />
      <Metric
        title={tr("طلبات شراء معلقة")}
        value={data.pendingPOCount.toLocaleString(intlLocale())}
        icon={ShoppingCart}
        note={tr("{0} تحويل معلق", data.pendingTransferCount)}
      />
    </div>
  );
}

async function RecentMovements() {
  const data = await GetInventoryOverviewAction();

  return (
    <div className="apple-card">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h2 className="text-[17px] font-semibold">{tr("آخر حركات المخزون")}</h2>
        <Link href="/inventory/movements" className={appleButton.plain}>{tr("عرض الكل")}</Link>
      </div>
      <div className="divide-y divide-border">
        {data.recentMovements.length === 0 ? (
          <p className="px-5 py-8 text-center text-[15px] text-muted-foreground">{tr("لا توجد حركات بعد")}</p>
        ) : (
          data.recentMovements.map((m) => (
            <div key={m.id} className="flex items-center gap-3 px-5 py-3">
              <img
                src={m.product.image}
                alt={m.product.name}
                className="size-9 shrink-0 rounded-[8px] object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium">{m.product.name}</p>
                {m.variant && <p className="text-[13px] text-muted-foreground">{m.variant.name}</p>}
                {m.note && <p className="truncate text-[13px] text-muted-foreground">{m.note}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <StockMovementBadge type={m.type} />
                <span
                  className={
                    m.quantity >= 0
                      ? "text-[13px] font-semibold text-(--sys-green)"
                      : "text-[13px] font-semibold text-(--sys-red)"
                  }
                >
                  {m.quantity >= 0 ? "+" : ""}
                  {m.quantity}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

async function LowStockAlert() {
  const data = await GetInventoryOverviewAction();

  if (!data.lowStockProducts.length) return null;

  return (
    <div className="apple-card overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 text-(--sys-orange)" />
          <h2 className="text-[17px] font-semibold">
            {tr("تنبيه: مخزون منخفض ({0} منتج)", data.lowStockProducts.length)}
          </h2>
        </div>
        <Link href="/inventory/movements" className={appleButton.plain}>{tr("تفاصيل")}</Link>
      </div>
      <div className="divide-y divide-border">
        {data.lowStockProducts.slice(0, 5).map((p) => (
          <div key={p.id} className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-3">
              <img src={p.image} alt={p.name} className="size-8 rounded-[8px] object-cover" />
              <div>
                <p className="text-[15px] font-medium">{p.name}</p>
                <p className="text-[13px] text-muted-foreground">{p.category}</p>
              </div>
            </div>
            <div className="text-end">
              <p className="text-[15px] font-bold text-(--sys-orange)">
                {tr("{0} متبقي", p.stock)}
              </p>
              <p className="text-[13px] text-muted-foreground">{tr("الحد: {0}", p.threshold)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function RestockRecommendations() {
  const recs = await GetRestockRecommendations();

  if (!recs.length) return null;

  return (
    <div className="apple-card">
      <div className="flex items-center gap-2 px-5 pt-5 pb-3">
        <Zap className="size-4 text-primary" />
        <h2 className="text-[17px] font-semibold">{tr("توصيات إعادة الطلب الذكية")}</h2>
      </div>
      <div className="divide-y divide-border">
        {recs.slice(0, 6).map((r) => (
          <div key={r.id} className="flex items-center gap-4 px-5 py-3">
            <img src={r.image} alt={r.name} className="size-9 rounded-[8px] object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium">{r.name}</p>
              <p className="text-[13px] text-muted-foreground">
                {tr("متوسط المبيعات: {0} وحدة/يوم", r.avgDailySales)}
                {r.daysUntilStockout !== null && tr(" · ينفد خلال {0} يوم", r.daysUntilStockout)}
              </p>
            </div>
            <div className="shrink-0 text-end">
              <Tag tone={r.urgency === "low" ? "warning" : "danger"}>{r.urgency === "out_of_stock" ? tr("نفد") : r.urgency === "critical" ? tr("عاجل") : tr("منخفض")}</Tag>
              <p className="mt-1 text-[13px] text-muted-foreground">{tr("اطلب: {0}", r.suggestedReorder)}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-border px-5 py-3">
        <Link href="/inventory/purchase-orders/new" className={appleButton.tinted}>
            <ShoppingCart className="size-4" />
            {tr("إنشاء طلب شراء")}
          </Link>
      </div>
    </div>
  );
}

export default async function InventoryDashboardPage() {
  await loadDashboardLocale();
  await requireUserId();
  const store = await prisma.store.findFirst({ where: await dashboardStoreWhere("inventory.view"), select: { id: true } });
  const inventoryEnabled = store ? await hasFeature(store.id, FEATURE_KEYS.INVENTORY) : false;

  if (!inventoryEnabled) {
    const { requiredPlan } = store
      ? await checkLimit(store.id, FEATURE_KEYS.INVENTORY)
      : { requiredPlan: null };
    return (
      <div className="space-y-6">
        <LargeTitle title={tr("إدارة المخزون")} subtitle={tr("نظرة شاملة على مخزونك وحركاته")} />
        <UpgradeRequiredCard
          title={tr("إدارة المخزون المتقدمة")}
          description={tr("الفروع، الموردون، وطلبات الشراء غير متاحة في باقتك الحالية.")}
          requiredPlanSlug={requiredPlan}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <LargeTitle
        title={tr("إدارة المخزون")}
        subtitle={tr("نظرة شاملة على مخزونك وحركاته")}
        actions={
          <>
            <Link href="/inventory/adjustments/new" className={appleButton.gray}>
              <ClipboardList className="size-4" />
              {tr("تسوية مخزون")}
            </Link>
            <Link href="/inventory/transfers/new" className={appleButton.gray}>
              <ArrowLeftRight className="size-4" />
              {tr("تحويل فرع")}
            </Link>
            <Link href="/inventory/purchase-orders/new" className={appleButton.filled}>
              <Truck className="size-4" />
              {tr("طلب شراء")}
            </Link>
          </>
        }
      />

      {/* Quick Nav */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {[
          { href: "/inventory/movements", icon: Box, label: tr("الحركات") },
          { href: "/inventory/adjustments", icon: ClipboardList, label: tr("التسويات") },
          { href: "/inventory/suppliers", icon: Users, label: tr("الموردون") },
          { href: "/inventory/purchase-orders", icon: ShoppingCart, label: tr("طلبات الشراء") },
          { href: "/inventory/transfers", icon: ArrowLeftRight, label: tr("التحويلات") },
          { href: "/inventory/branches", icon: Warehouse, label: tr("الفروع") },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="apple-card apple-press flex flex-col items-center gap-2 p-3.5 text-center hover:bg-card/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <item.icon className="size-[22px] text-primary" strokeWidth={1.8} />
            <span className="text-[13px] font-medium">{item.label}</span>
          </Link>
        ))}
      </div>

      {/* Stats Cards */}
      <Suspense fallback={<div className="apple-card h-40 animate-pulse" />}>
        <OverviewCards />
      </Suspense>

      {/* Low Stock Alert */}
      <Suspense fallback={null}>
        <LowStockAlert />
      </Suspense>

      {/* Bottom grid: Restock + Recent Movements */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Suspense fallback={<div className="apple-card h-64 animate-pulse" />}>
          <RestockRecommendations />
        </Suspense>
        <Suspense fallback={<div className="apple-card h-64 animate-pulse" />}>
          <RecentMovements />
        </Suspense>
      </div>
    </div>
  );
}
