import Link from "next/link";
import { Plus, ShoppingCart } from "lucide-react";
import {
  appleButton,
  BackLink,
  LargeTitle,
  Pager,
  readPage,
  readParam,
  Segmented,
  Tag,
  Unavailable,
  type PillTone,
  type SearchParamsRecord,
} from "@/components/saas-page";
import { GetPurchaseOrdersAction } from "@/actions/inventory/purchase-orders.actions";
import { Button } from "@/components/ui/button";
import { PurchaseOrderStatus } from "@prisma/client";
import { intlLocale, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

const STATUS_CONFIG: Record<PurchaseOrderStatus, { label: string; tone: PillTone }> = {
  DRAFT: { get label() { return tr("مسودة"); }, tone: "neutral" },
  SENT: { get label() { return tr("مُرسل للمورد"); }, tone: "info" },
  PARTIAL: { get label() { return tr("استلام جزئي"); }, tone: "warning" },
  RECEIVED: { get label() { return tr("مُستلم بالكامل"); }, tone: "success" },
  CANCELLED: { get label() { return tr("ملغي"); }, tone: "danger" },
};

const STATUS_FILTERS = [
  { value: "", get label() { return tr("الكل"); } },
  { value: "DRAFT", get label() { return tr("مسودة"); } },
  { value: "SENT", get label() { return tr("مُرسل"); } },
  { value: "PARTIAL", get label() { return tr("جزئي"); } },
  { value: "RECEIVED", get label() { return tr("مُستلم"); } },
  { value: "CANCELLED", get label() { return tr("ملغي"); } },
];

export default async function PurchaseOrdersPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const page = readPage(params);
  const rawStatus = readParam(params, "status");
  const status = rawStatus && rawStatus in PurchaseOrderStatus ? (rawStatus as PurchaseOrderStatus) : undefined;

  const data = await GetPurchaseOrdersAction({ page, status });

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory">{tr("المخزون")}</BackLink>}
        title={tr("طلبات الشراء")}
        actions={
          <Link href="/inventory/purchase-orders/new" className={appleButton.filled}>
            <Plus className="size-4" />
            {tr("طلب شراء جديد")}
          </Link>
        }
      />

      <Segmented
        label={tr("حالة الطلب")}
        param="status"
        basePath="/inventory/purchase-orders"
        searchParams={params}
        segments={STATUS_FILTERS.map((f) => ({ label: f.label, value: f.value || undefined }))}
      />

      {data.items.length === 0 ? (
        <div className="apple-card">
          <Unavailable
            icon={ShoppingCart}
            title={tr("لا توجد طلبات شراء")}
            action={
              <Link href="/inventory/purchase-orders/new" className={appleButton.tinted}>
              <Plus className="size-4" />
              {tr("إنشاء أول طلب شراء")}
            </Link>
            }
          />
        </div>
      ) : (
        <div className="apple-card overflow-hidden">
          <div className="overflow-x-auto">
          <table className="apple-table">
            <thead>
              <tr>
                <th>{tr("رقم الأمر")}</th>
                <th>{tr("المورد")}</th>
                <th>{tr("الفرع")}</th>
                <th>{tr("الحالة")}</th>
                <th className="text-center">{tr("المنتجات")}</th>
                <th>{tr("الإجمالي")}</th>
                <th>{tr("تاريخ الإنشاء")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((po) => {
                const cfg = STATUS_CONFIG[po.status];
                return (
                  <tr key={po.id}>
                    <td>
                      <span className="font-mono text-[13px] font-semibold">{po.orderNumber}</span>
                    </td>
                    <td>{po.supplier?.name ?? "—"}</td>
                    <td className="text-muted-foreground">{po.branch?.name ?? "—"}</td>
                    <td>
                      <Tag tone={cfg.tone}>{cfg.label}</Tag>
                    </td>
                    <td className="text-center tabular-nums">{po._count.items}</td>
                    <td className="tabular-nums">
                      {new Intl.NumberFormat(intlLocale(), { style: "currency", currency: "EGP" }).format(po.totalAmount / 100)}
                    </td>
                    <td className="whitespace-nowrap text-[13px] text-muted-foreground">
                      {new Intl.DateTimeFormat(intlLocale(), { day: "2-digit", month: "short", year: "numeric" }).format(new Date(po.createdAt))}
                    </td>
                    <td>
                      <Link href={`/dashboard/inventory/purchase-orders/${po.id}`}>
                        <Button variant="ghost" size="sm">{tr("عرض")}</Button>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          {data.totalPages > 1 && (
            <div className="border-t-[0.5px] border-border">
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/inventory/purchase-orders" searchParams={params} noun={tr("طلب شراء")} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
