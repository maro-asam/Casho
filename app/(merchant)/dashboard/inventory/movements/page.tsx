import { Suspense } from "react";
import Link from "next/link";
import { BackLink, LargeTitle, Pager, readPage, readParam, Segmented, type SearchParamsRecord } from "@/components/saas-page";
import { GetMovementsAction } from "@/actions/inventory/movements.actions";
import { StockMovementBadge } from "../_components/StockMovementBadge";
import { StockMovementType } from "@prisma/client";
import { intlLocale, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

const MOVEMENT_TYPES = [
  { value: "", get label() { return tr("الكل"); } },
  { value: "SALE", get label() { return tr("بيع"); } },
  { value: "RETURN", get label() { return tr("إرجاع"); } },
  { value: "PURCHASE", get label() { return tr("شراء"); } },
  { value: "ADJUSTMENT", get label() { return tr("تسوية"); } },
  { value: "DAMAGE", get label() { return tr("تلف"); } },
  { value: "TRANSFER_IN", get label() { return tr("تحويل وارد"); } },
  { value: "TRANSFER_OUT", get label() { return tr("تحويل صادر"); } },
];

async function MovementsTable({
  page,
  type,
  search,
  params,
}: {
  page: number;
  type?: StockMovementType;
  search?: string;
  params?: SearchParamsRecord;
}) {
  const data = await GetMovementsAction({
    page,
    pageSize: 30,
    type,
    search,
  });

  return (
    <div className="apple-card overflow-hidden">
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="apple-table">
          <thead>
            <tr>
              <th>{tr("المنتج")}</th>
              <th>{tr("النوع")}</th>
              <th className="text-center">{tr("الكمية")}</th>
              <th className="text-center">{tr("قبل")}</th>
              <th className="text-center">{tr("بعد")}</th>
              <th>{tr("الفرع")}</th>
              <th>{tr("ملاحظة")}</th>
              <th>{tr("التاريخ")}</th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-muted-foreground">
                  {tr("لا توجد حركات")}
                </td>
              </tr>
            ) : (
              data.items.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <img
                        src={m.product.image}
                        alt={m.product.name}
                        className="size-8 shrink-0 rounded-md object-cover"
                      />
                      <div>
                        <Link
                          href={`/dashboard/products/${m.product.id}/edit`}
                          className="font-medium hover:underline"
                        >
                          {m.product.name}
                        </Link>
                        {m.variant && (
                          <p className="text-[13px] text-muted-foreground">{m.variant.name}</p>
                        )}
                        {m.product.sku && (
                          <p className="font-mono text-[13px] text-muted-foreground">{m.product.sku}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <StockMovementBadge type={m.type} />
                  </td>
                  <td className="text-center">
                    <span
                      className={
                        m.quantity >= 0
                          ? "font-semibold text-(--sys-green)"
                          : "font-semibold text-(--sys-red)"
                      }
                    >
                      {m.quantity >= 0 ? "+" : ""}
                      {m.quantity}
                    </span>
                  </td>
                  <td className="text-center tabular-nums text-muted-foreground">
                    {m.stockBefore}
                  </td>
                  <td className="text-center font-semibold tabular-nums">
                    {m.stockAfter}
                  </td>
                  <td className="text-muted-foreground">
                    {m.branch?.name ?? "—"}
                  </td>
                  <td className="max-w-xs text-muted-foreground">
                    <p className="truncate text-[13px]">{m.note ?? "—"}</p>
                  </td>
                  <td className="whitespace-nowrap text-[13px] text-muted-foreground">
                    {new Intl.DateTimeFormat(intlLocale(), {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(m.createdAt))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
            <div className="border-t-[0.5px] border-border">
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/inventory/movements" searchParams={params} noun={tr("حركة")} />
            </div>
          )}
    </div>
  );
}

export default async function MovementsPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const page = readPage(params);
  const rawType = readParam(params, "type");
  const type = rawType && rawType in StockMovementType ? (rawType as StockMovementType) : undefined;
  const search = readParam(params, "search");

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory">{tr("المخزون")}</BackLink>}
        title={tr("سجل حركات المخزون")}
        />

      <Segmented
        label={tr("نوع الحركة")}
        param="type"
        basePath="/inventory/movements"
        searchParams={params}
        segments={MOVEMENT_TYPES.map((t) => ({ label: t.label, value: t.value || undefined }))}
      />

      <Suspense
        key={`${page}-${type}-${search}`}
        fallback={<div className="h-64 apple-card animate-pulse" />}
      >
        <MovementsTable page={page} type={type} search={search} params={params} />
      </Suspense>
    </div>
  );
}
