import { notFound } from "next/navigation";

import { GetAdjustmentDetailAction } from "@/actions/inventory/adjustments.actions";
import { BackLink, Card, LargeTitle, Row, Rows, Tag } from "@/components/saas-page";
import { intlLocale, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { cn } from "@/lib/utils";
import { REASON_LABELS, REASON_TONES } from "../_components/adjustment-meta";

export default async function AdjustmentDetailPage({ params }: { params: Promise<{ adjustmentId: string }> }) {
  await loadDashboardLocale();
  const { adjustmentId } = await params;
  const adjustment = await GetAdjustmentDetailAction(adjustmentId).catch((error: unknown) => {
    if (error instanceof Error && error.message === "التسوية غير موجودة") notFound();
    throw error;
  });
  const date = new Intl.DateTimeFormat(intlLocale(), { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Cairo" }).format(
    adjustment.createdAt,
  );

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory/adjustments">{tr("تسويات المخزون")}</BackLink>}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {tr("تفاصيل التسوية")}
            <Tag tone={REASON_TONES[adjustment.reason]}>{REASON_LABELS[adjustment.reason]}</Tag>
          </span>
        }
        subtitle={date}
      />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card title={tr("المنتجات ({0})", adjustment.items.length)} className="min-w-0 overflow-hidden lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="apple-table">
              <thead>
                <tr>
                  <th>{tr("المنتج")}</th>
                  <th>{tr("قبل")}</th>
                  <th>{tr("بعد")}</th>
                  <th>{tr("التغيير")}</th>
                </tr>
              </thead>
              <tbody>
                {adjustment.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.product.image} alt="" className="size-9 shrink-0 rounded-[8px] object-cover" />
                        <div className="min-w-0">
                          <p>{item.product.name}</p>
                          {(item.variant || item.product.sku) && (
                            <p className="text-[13px] text-muted-foreground">
                              {[item.variant?.name, item.product.sku].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="text-muted-foreground tabular-nums">{item.quantityBefore}</td>
                    <td className="tabular-nums">{item.quantityAfter}</td>
                    <td>
                      <span
                        dir="ltr"
                        className={cn(
                          "font-semibold tabular-nums",
                          item.quantityChange > 0 && "text-(--sys-green)",
                          item.quantityChange < 0 && "text-(--sys-red)",
                        )}
                      >
                        {item.quantityChange > 0 ? "+" : ""}
                        {item.quantityChange}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={tr("بيانات التسوية")} className="min-w-0">
          <Rows>
            <Row label={tr("الفرع")}>{adjustment.branch?.name ?? "—"}</Row>
            <Row label={tr("بواسطة")}>{adjustment.user.name ?? "—"}</Row>
            {adjustment.reference && <Row label={tr("المرجع")}>{adjustment.reference}</Row>}
          </Rows>
          {adjustment.notes && (
            <div className="border-t-[0.5px] border-border px-5 py-4">
              <p className="text-[13px] text-muted-foreground">{tr("ملاحظة")}</p>
              <p className="mt-1 text-[15px] leading-6 break-words whitespace-pre-wrap">{adjustment.notes}</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
