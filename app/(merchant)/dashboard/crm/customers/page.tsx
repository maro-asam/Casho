import { Metadata } from "next";
import Link from "next/link";
import { Users, Phone, Mail, ArrowLeft, Wallet, Gift } from "lucide-react";

import { LargeTitle, ListCard, Pager, SearchInput, Segmented, SelectFilter, Unavailable } from "@/components/saas-page";
import DashboardSectionHeader from "@/app/(merchant)/_components/main/DashboardSectionHeader";
import { GetCRMCustomersAction } from "@/actions/crm/customers.actions";
import { computeHealthScore } from "@/lib/crm/health-score";
import { GetTagsAction } from "@/actions/crm/customer-tags.actions";
import { CreateCustomerDialog } from "../_components/CreateCustomerDialog";
import { CustomerHealthBadge, CustomerStatusBadge } from "../_components/CustomerHealthBadge";
import { formatMoneyFromPiasters } from "@/lib/subscriptions";
import { CustomerStatus } from "@prisma/client";
import { intlLocale, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("العملاء — CRM") };
}

const PAGE_SIZE = 20;

export default async function CustomersListPage({
  searchParams,
}: {
  searchParams?: Promise<{
    page?: string;
    q?: string;
    status?: string;
    tag?: string;
    segment?: string;
  }>;
}) {
  await loadDashboardLocale();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp?.page ?? 1));
  const search = sp?.q ?? "";
  const status = sp?.status as CustomerStatus | undefined;
  const tagId = sp?.tag;
  const segmentId = sp?.segment;

  const [{ customers, total }, tags] = await Promise.all([
    GetCRMCustomersAction({ page, search, status, tagId, segmentId }),
    GetTagsAction(),
  ]);

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        title={tr("العملاء")}
        subtitle={tr("جميع عملاء متجرك مع بياناتهم وتحليلاتهم")}
        actions={<CreateCustomerDialog />}
      />

      <div className="space-y-4">
        <Segmented
          label={tr("حالة العميل")}
          param="status"
          basePath="/crm/customers"
          searchParams={sp}
          segments={[
            { label: tr("الكل") },
            { label: tr("نشط"), value: "ACTIVE" },
            { label: "VIP", value: "VIP" },
            { label: tr("غير نشط"), value: "INACTIVE" },
            { label: tr("محظور"), value: "BLOCKED" },
          ]}
        />

        <ListCard
          toolbar={
            <>
              <SearchInput placeholder={tr("بحث بالاسم أو الهاتف أو البريد...")} />
              {tags.length > 0 && (
                <SelectFilter
                  label={tr("العلامة")}
                  param="tag"
                  allLabel={tr("كل العلامات")}
                  options={tags.map((tag) => ({ value: tag.id, label: `${tag.name} (${tag._count.assignments})` }))}
                />
              )}
            </>
          }
          footer={
            total > 0 && <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath="/crm/customers" searchParams={sp} noun={tr("عميل")} />
          }
        >
          {customers.length === 0 ? (
            <Unavailable
              icon={Users}
              title={tr("لا يوجد عملاء")}
              description={search ? tr("لا توجد نتائج لهذا البحث") : tr("أضف أول عميل لمتجرك")}
            />
          ) : (
          <div className="overflow-x-auto">
            <table className="apple-table">
              <thead>
                <tr>
                  <th>{tr("العميل")}</th>
                  <th className="hidden sm:table-cell">{tr("جهة التواصل")}</th>
                  <th className="text-center">{tr("الطلبات")}</th>
                  <th className="hidden md:table-cell">{tr("إجمالي الإنفاق")}</th>
                  <th className="text-center hidden lg:table-cell">{tr("النقاط")}</th>
                  <th className="text-center hidden lg:table-cell">{tr("الصحة")}</th>
                  <th className="text-center">{tr("الحالة")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const lastOrderDaysAgo = c.lastOrder
                    ? Math.floor(
                        (Date.now() - new Date(c.lastOrder.createdAt).getTime()) /
                          (1000 * 60 * 60 * 24)
                      )
                    : null;

                  const health = computeHealthScore({
                    lastOrderDate: c.lastOrder?.createdAt ? new Date(c.lastOrder.createdAt) : null,
                    orderCount: c.orderCount,
                    totalSpend: c.totalSpend,
                  });

                  return (
                    <tr key={c.id}>
                      {/* Customer */}
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[15px] font-bold text-primary">
                            {(c.name ?? c.phone)[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{c.name ?? "—"}</p>
                            <p className="text-[13px] text-muted-foreground">{c.phone}</p>
                            {/* Tags */}
                            {c.tags.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {c.tags.slice(0, 2).map((t) => (
                                  <span
                                    key={t.tag.id}
                                    className="rounded-sm px-1.5 py-0 text-[12px] font-medium"
                                    style={{
                                      backgroundColor: t.tag.color ? `${t.tag.color}20` : undefined,
                                      color: t.tag.color ?? undefined,
                                    }}
                                  >
                                    {t.tag.name}
                                  </span>
                                ))}
                                {c.tags.length > 2 && (
                                  <span className="text-[12px] text-muted-foreground">
                                    +{c.tags.length - 2}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="hidden sm:table-cell">
                        <div className="space-y-0.5">
                          {c.email && (
                            <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                              <Mail className="size-3" />
                              <span className="truncate max-w-32">{c.email}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                            <Phone className="size-3" />
                            <span dir="ltr">{c.phone}</span>
                          </div>
                        </div>
                      </td>

                      {/* Orders */}
                      <td className="text-center">
                        <div className="flex flex-col items-center">
                          <span className="font-semibold">{c.orderCount}</span>
                          {lastOrderDaysAgo !== null && (
                            <span className="text-[12px] text-muted-foreground">
                              {tr("آخره قبل {0}د", lastOrderDaysAgo)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Spend */}
                      <td className="hidden md:table-cell">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-primary">
                            {formatMoneyFromPiasters(c.totalSpend)}
                          </p>
                          {c.walletBalance > 0 && (
                            <div className="flex items-center gap-1 text-[12px] text-(--sys-green)">
                              <Wallet className="size-2.5" />
                              {formatMoneyFromPiasters(c.walletBalance)}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Points */}
                      <td className="text-center hidden lg:table-cell">
                        {c.points > 0 ? (
                          <div className="flex items-center justify-center gap-1">
                            <Gift className="size-3 text-(--sys-indigo)" />
                            <span className="text-[15px] font-medium">{c.points.toLocaleString(intlLocale())}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Health */}
                      <td className="text-center hidden lg:table-cell">
                        <CustomerHealthBadge category={health.category} score={health.score} />
                      </td>

                      {/* Status */}
                      <td className="text-center">
                        <CustomerStatusBadge status={c.status} />
                      </td>

                      {/* Action */}
                      <td>
                        <Link
                          href={`/dashboard/crm/customers/${c.id}`}
                          className="flex items-center gap-1 text-[13px] text-primary hover:underline"
                        >
                          <span>{tr("تفاصيل")}</span>
                          <ArrowLeft className="size-3 ltr:-scale-x-100" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </ListCard>
      </div>
    </div>
  );
}
