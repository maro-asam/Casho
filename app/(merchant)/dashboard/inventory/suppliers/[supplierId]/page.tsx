import Link from "next/link";
import { Edit } from "lucide-react";
import { appleButton, BackLink, LargeTitle, Tag, type PillTone } from "@/components/saas-page";
import { GetSupplierDetailAction } from "@/actions/inventory/suppliers.actions";
import { Button } from "@/components/ui/button";
import { SupplierStatusButton } from "../_components/SupplierStatusButton";
import { intlLocale, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

const PO_STATUS: Record<string, { label: string; tone: PillTone }> = {
  DRAFT: { get label() { return tr("مسودة"); }, tone: "neutral" },
  SENT: { get label() { return tr("مُرسل"); }, tone: "info" },
  PARTIAL: { get label() { return tr("استلام جزئي"); }, tone: "warning" },
  RECEIVED: { get label() { return tr("مُستلم"); }, tone: "success" },
  CANCELLED: { get label() { return tr("ملغي"); }, tone: "danger" },
};

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ supplierId: string }>;
}) {
  await loadDashboardLocale();
  const { supplierId } = await params;
  const supplier = await GetSupplierDetailAction(supplierId);

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory/suppliers">{tr("الموردون")}</BackLink>}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {supplier.name}
            {!supplier.isActive && <Tag tone="neutral">{tr("غير نشط")}</Tag>}
          </span>
        }
        actions={
          <>
            <SupplierStatusButton supplierId={supplier.id} isActive={supplier.isActive} />
            <Link href={`/inventory/suppliers/${supplier.id}/edit`} className={appleButton.gray}>
              <Edit className="size-4" />
              {tr("تعديل")}
            </Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Info card */}
        <div className="apple-card min-w-0 p-5">
          <h2 className="mb-4 font-semibold">{tr("بيانات المورد")}</h2>
          <dl className="space-y-3 text-[15px]">
            {supplier.phone && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr("الهاتف")}</dt>
                <dd dir="ltr">{supplier.phone}</dd>
              </div>
            )}
            {supplier.email && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr("البريد")}</dt>
                <dd dir="ltr">{supplier.email}</dd>
              </div>
            )}
            {supplier.address && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr("العنوان")}</dt>
                <dd className="text-end">{supplier.address}</dd>
              </div>
            )}
            {supplier.taxNumber && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr("الرقم الضريبي")}</dt>
                <dd dir="ltr">{supplier.taxNumber}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{tr("الرصيد المستحق")}</dt>
              <dd className={supplier.balance > 0 ? "font-semibold text-(--sys-orange)" : ""}>
                {supplier.balance > 0
                  ? new Intl.NumberFormat(intlLocale(), { style: "currency", currency: "EGP" }).format(supplier.balance / 100)
                  : tr("لا يوجد")}
              </dd>
            </div>
          </dl>
          {supplier.notes && (
            <div className="mt-4 rounded-lg bg-muted/50 p-3 text-[15px] text-muted-foreground">
              {supplier.notes}
            </div>
          )}
        </div>

        {/* Products */}
        <div className="apple-card min-w-0 overflow-hidden lg:col-span-2">
          <h2 className="px-5 font-semibold pt-5 pb-3">
            {tr("المنتجات المرتبطة ({0})", supplier.products.length)}
          </h2>
          <div className="divide-y divide-border">
            {supplier.products.length === 0 ? (
              <p className="px-5 py-6 text-center text-[15px] text-muted-foreground">
                {tr("لا توجد منتجات مرتبطة")}
              </p>
            ) : (
              supplier.products.map(({ product, isPrimary, costPrice }) => (
                <div key={product.id} className="flex items-center gap-3 px-5 py-3">
                  <img src={product.image} alt={product.name} className="size-9 rounded-md object-cover" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/dashboard/products/${product.id}/edit`} className="font-medium hover:underline">
                      {product.name}
                    </Link>
                    {product.sku && <p className="font-mono text-[13px] text-muted-foreground">{product.sku}</p>}
                  </div>
                  {isPrimary && <Tag tone="info">{tr("رئيسي")}</Tag>}
                  {costPrice && (
                    <span className="text-[15px] text-muted-foreground">
                      {tr("{0} ج", costPrice)}
                    </span>
                  )}
                  <span className="text-[15px] tabular-nums text-muted-foreground">
                    {tr("مخزون: {0}", product.stock)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Purchase Orders */}
      {supplier.purchaseOrders.length > 0 && (
        <div className="apple-card overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 className="font-semibold">{tr("آخر طلبات الشراء")}</h2>
            <Link href={`/dashboard/inventory/purchase-orders?supplierId=${supplier.id}`}>
              <Button variant="ghost" size="sm">{tr("عرض الكل")}</Button>
            </Link>
          </div>
          <div className="overflow-x-auto">
          <table className="apple-table">
            <thead>
              <tr>
                <th>{tr("رقم الأمر")}</th>
                <th>{tr("الحالة")}</th>
                <th className="text-center">{tr("المنتجات")}</th>
                <th>{tr("الإجمالي")}</th>
                <th>{tr("التاريخ")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {supplier.purchaseOrders.map((po) => {
                const st = PO_STATUS[po.status] ?? { label: po.status, tone: "info" as const };
                return (
                  <tr key={po.id}>
                    <td className="font-mono text-[13px]">{po.orderNumber}</td>
                    <td>
                      <Tag tone={st.tone}>{st.label}</Tag>
                    </td>
                    <td className="text-center">{po._count.items}</td>
                    <td className="tabular-nums">
                      {new Intl.NumberFormat(intlLocale(), { style: "currency", currency: "EGP" }).format(po.totalAmount / 100)}
                    </td>
                    <td className="text-[13px] text-muted-foreground">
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
        </div>
      )}
    </div>
  );
}
