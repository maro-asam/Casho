import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { appleButton, BackLink, LargeTitle, Pager, readPage, readParam, Segmented, StatusText, Unavailable, type SearchParamsRecord } from "@/components/saas-page";
import { GetSuppliersAction } from "@/actions/inventory/suppliers.actions";
import { Button } from "@/components/ui/button";
import { intlLocale, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

function formatBalance(piasters: number) {
  if (piasters === 0) return null;
  return new Intl.NumberFormat(intlLocale(), { style: "currency", currency: "EGP" }).format(
    piasters / 100,
  );
}

export default async function SuppliersPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const page = readPage(params);
  const rawStatus = readParam(params, "status");
  const status = rawStatus === "inactive" || rawStatus === "all" ? rawStatus : "active";
  const data = await GetSuppliersAction({ page, status });

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory">{tr("المخزون")}</BackLink>}
        title={tr("الموردون")}
        actions={
          <Link href="/inventory/suppliers/new" className={appleButton.filled}>
            <Plus className="size-4" />
            {tr("مورد جديد")}
          </Link>
        }
      />

      {data.counts.all > 0 && (
        <Segmented
          label={tr("حالة المورد")}
          param="status"
          basePath="/inventory/suppliers"
          searchParams={params}
          segments={[
            { label: tr("نشط"), count: data.counts.active },
            { label: tr("غير نشط"), value: "inactive", count: data.counts.inactive },
            { label: tr("الكل"), value: "all", count: data.counts.all },
          ]}
        />
      )}

      {data.counts.all > 0 && data.items.length === 0 ? (
        <div className="apple-card">
          <Unavailable
            icon={Users}
            title={status === "inactive" ? tr("مفيش موردين غير نشطين") : tr("مفيش موردين نشطين")}
            description={
              status === "inactive"
                ? tr("المورد اللي تعطّله هيظهر هنا، وتقدر تفعّله تاني في أي وقت.")
                : tr("كل الموردين عندك متعطّلين. فعّل واحد منهم أو ضيف مورد جديد.")
            }
          />
        </div>
      ) : data.items.length === 0 ? (
        <div className="apple-card">
          <Unavailable
            icon={Users}
            title={tr("لا يوجد موردون بعد")}
            action={
              <Link href="/inventory/suppliers/new" className={appleButton.tinted}>
              <Plus className="size-4" />
              {tr("إضافة أول مورد")}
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
                <th>{tr("الاسم")}</th>
                <th>{tr("التواصل")}</th>
                <th className="text-center">{tr("المنتجات")}</th>
                <th className="text-center">{tr("طلبات الشراء")}</th>
                <th>{tr("الرصيد المستحق")}</th>
                <th>{tr("الحالة")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.id}>
                  <td>
                    <p className="font-medium">{s.name}</p>
                    {s.address && <p className="text-[13px] text-muted-foreground">{s.address}</p>}
                  </td>
                  <td className="text-muted-foreground">
                    {s.phone && <p>{s.phone}</p>}
                    {s.email && <p className="text-[13px]">{s.email}</p>}
                  </td>
                  <td className="text-center tabular-nums">{s._count.products}</td>
                  <td className="text-center tabular-nums">{s._count.purchaseOrders}</td>
                  <td>
                    {s.balance > 0 ? (
                      <span className="font-semibold text-(--sys-orange)">
                        {formatBalance(s.balance)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td>
                    <StatusText tone={s.isActive ? "success" : "neutral"}>{s.isActive ? tr("نشط") : tr("غير نشط")}</StatusText>
                  </td>
                  <td>
                    <Link href={`/dashboard/inventory/suppliers/${s.id}`}>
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
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/inventory/suppliers" searchParams={params} noun={tr("مورد")} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
