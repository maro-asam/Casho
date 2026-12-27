import Link from "next/link";
import { Plus, ClipboardList } from "lucide-react";
import { appleButton, BackLink, LargeTitle, Pager, readPage, Tag, Unavailable, type PillTone, type SearchParamsRecord } from "@/components/saas-page";
import { GetAdjustmentsAction } from "@/actions/inventory/adjustments.actions";
import { Button } from "@/components/ui/button";
import { AdjustmentReason } from "@prisma/client";
import { intlLocale, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

const REASON_LABELS: Record<AdjustmentReason, string> = {
  get DAMAGE() { return tr("تلف"); },
  get THEFT() { return tr("سرقة"); },
  get EXPIRY() { return tr("انتهاء صلاحية"); },
  get COUNT_CORRECTION() { return tr("تصحيح جرد"); },
  get LOSS() { return tr("ضياع"); },
  get FOUND() { return tr("عثر عليه"); },
  get OTHER() { return tr("أخرى"); },
};

const REASON_TONES: Record<AdjustmentReason, PillTone> = {
  DAMAGE: "danger",
  THEFT: "danger",
  EXPIRY: "danger",
  COUNT_CORRECTION: "neutral",
  LOSS: "danger",
  FOUND: "neutral",
  OTHER: "neutral",
};

export default async function AdjustmentsPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const page = readPage(params);
  const data = await GetAdjustmentsAction({ page });

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory">{tr("المخزون")}</BackLink>}
        title={tr("تسويات المخزون")}
        actions={
          <Link href="/inventory/adjustments/new" className={appleButton.filled}>
            <Plus className="size-4" />
            {tr("تسوية جديدة")}
          </Link>
        }
      />

      {data.items.length === 0 ? (
        <div className="apple-card">
          <Unavailable
            icon={ClipboardList}
            title={tr("لا توجد تسويات بعد")}
            action={
              <Link href="/inventory/adjustments/new" className={appleButton.tinted}>
              <Plus className="size-4" />
              {tr("إنشاء أول تسوية")}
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
                <th>{tr("السبب")}</th>
                <th>{tr("عدد المنتجات")}</th>
                <th>{tr("الفرع")}</th>
                <th>{tr("بواسطة")}</th>
                <th>{tr("ملاحظة")}</th>
                <th>{tr("التاريخ")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Tag tone={REASON_TONES[a.reason]}>{REASON_LABELS[a.reason]}</Tag>
                  </td>
                  <td className="tabular-nums">{tr("{0} منتج", a._count.items)}</td>
                  <td className="text-muted-foreground">{a.branch?.name ?? tr("الكل")}</td>
                  <td className="text-muted-foreground">{a.user.name ?? "—"}</td>
                  <td className="max-w-xs">
                    <p className="truncate text-[13px] text-muted-foreground">{a.notes ?? "—"}</p>
                  </td>
                  <td className="whitespace-nowrap text-[13px] text-muted-foreground">
                    {new Intl.DateTimeFormat(intlLocale(), {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(a.createdAt))}
                  </td>
                  <td>
                    <Link href={`/dashboard/inventory/adjustments/${a.id}`}>
                      <Button variant="ghost" size="sm">{tr("تفاصيل")}</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          {data.totalPages > 1 && (
            <div className="border-t-[0.5px] border-border">
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/inventory/adjustments" searchParams={params} noun={tr("تسوية")} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
