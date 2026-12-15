import Link from "next/link";
import type { Metadata } from "next";
import { CreditCard, Receipt, RefreshCw, Wallet } from "lucide-react";

import { GetBranchPaymentsAction } from "@/actions/inventory/branches.actions";
import { Card, LargeTitle, Pager, SelectFilter, Tag, Unavailable, readPage, readParam, type SearchParamsRecord } from "@/components/saas-page";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { BILLING_STATE_META, egp, priceLine, shortDate } from "../_components/branch-meta";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("مدفوعات الفروع") };
}

const BASE_PATH = "/inventory/branches/billing";
const nf = lazyIntl.number();

export default async function BranchPaymentsPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const branchParam = readParam(params, "branch");
  const first = await GetBranchPaymentsAction({ page: readPage(params) });
  const branchId = branchParam && first.branches.some((b) => b.id === branchParam) ? branchParam : undefined;
  const data = branchId ? await GetBranchPaymentsAction({ page: readPage(params), branchId }) : first;

  const nextRenewal = data.branches
    .filter((b) => b.state === "active" && b.paidUntil)
    .sort((a, b) => a.paidUntil!.getTime() - b.paidUntil!.getTime())[0];

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        eyebrow={
          <Link href="/inventory/branches" className="text-[15px] text-primary hover:underline">
            {tr("الفروع")}
          </Link>
        }
        title={tr("مدفوعات الفروع")}
        subtitle={tr("كل مبلغ اتدفع على فرع إضافي: إمتى، لأنهي فرع، وعن أنهي فترة.")}
      />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-border/60 lg:grid-cols-4">
        <Stat label={tr("إجمالي المدفوع")} value={egp(data.totalPaid)} hint={tr("على كل الفروع")} />
        <Stat label={tr("فروع بفلوس")} value={nf.format(data.branches.length)} hint={tr("{0} شغال", nf.format(data.branches.filter((b) => b.isActive).length))} />
        <Stat label={tr("السعر دلوقتي")} value={egp(data.pricing.price)} hint={data.pricing.interval === "MONTHLY" ? tr("في الشهر لكل فرع") : tr("مرة واحدة لكل فرع")} />
        <Stat
          label={tr("التجديد الجاي")}
          value={nextRenewal ? shortDate(nextRenewal.paidUntil!) : "—"}
          hint={nextRenewal ? tr("{0} · {1}", nextRenewal.name, egp(nextRenewal.billingPrice ?? 0)) : tr("مفيش تجديد شهري")}
        />
      </dl>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="apple-card overflow-hidden lg:col-span-2">
          {data.branches.length > 1 && (
            <div className="flex justify-end p-4 sm:px-5">
              <SelectFilter
                label={tr("الفرع")}
                param="branch"
                allLabel={tr("كل الفروع")}
                className="h-9 rounded-full border-0 bg-muted text-[15px] shadow-none sm:w-48"
                options={data.branches.map((b) => ({ value: b.id, label: b.name }))}
              />
            </div>
          )}

          {data.rows.length === 0 ? (
            <Unavailable
              icon={Receipt}
              title={branchId ? tr("مفيش مدفوعات للفرع ده") : tr("مفيش مدفوعات لسه")}
              description={tr("أول ما تدفع رسوم فرع إضافي هتلاقيها هنا، ومعاها في سجل رصيدك.")}
              className={data.branches.length > 1 ? "border-t-[0.5px] border-border" : undefined}
            />
          ) : (
            <>
              <ul className={data.branches.length > 1 ? "apple-rows border-t-[0.5px] border-border [--row-inset:72px]" : "apple-rows [--row-inset:72px]"}>
                {data.rows.map((r) => {
                  const Icon = r.topupRequestId ? CreditCard : r.paidById ? Wallet : RefreshCw;
                  return (
                    <li key={r.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                        <Icon className="size-5" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] leading-5">
                          {r.branch.name}
                          <span className="text-muted-foreground">
                            {" · "}
                            {r.interval === "MONTHLY"
                              ? r.period === 0
                                ? tr("أول شهر")
                                : tr("تجديد رقم {0}", nf.format(r.period))
                              : tr("رسوم فتح الفرع")}
                          </span>
                        </p>
                        <p className="truncate text-[13px] text-muted-foreground">
                          {[
                            shortDate(r.createdAt),
                            r.periodEnd ? tr("الفترة {0} – {1}", shortDate(r.periodStart), shortDate(r.periodEnd)) : null,
                            r.topupRequestId ? tr("بالكارت أو المحفظة") : r.paidById ? tr("من الرصيد") : tr("تجديد تلقائي من الرصيد"),
                            r.paidBy,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <p className="shrink-0 text-[15px] font-semibold tabular-nums">{egp(r.amount)}</p>
                    </li>
                  );
                })}
              </ul>
              <div className="border-t-[0.5px] border-border">
                <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath={BASE_PATH} searchParams={params} noun={tr("دفعة")} />
              </div>
            </>
          )}
        </section>

        <Card title={tr("الفروع اللي بفلوس")} subtitle={tr("الفرع الرئيسي مع اشتراك المتجر ومش هنا.")}>
          {data.branches.length === 0 ? (
            <p className="px-5 pb-5 text-[13px] text-muted-foreground">{tr("لسه مفيش فروع إضافية.")}</p>
          ) : (
            <ul className="apple-rows pb-2 [--row-inset:20px]">
              {data.branches.map((b) => {
                const meta = b.state ? BILLING_STATE_META[b.state] : null;
                return (
                  <li key={b.id} className="flex items-center gap-3 px-5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] leading-5">{b.name}</p>
                      <p className="truncate text-[12px] text-muted-foreground">
                        {b.state === "active" && b.paidUntil
                          ? tr("بيتجدد {0}", shortDate(b.paidUntil))
                          : priceLine(b.billingPrice ?? 0, b.billingInterval)}
                      </p>
                    </div>
                    {meta && <Tag tone={meta.tone}>{meta.label}</Tag>}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <p className="px-1 text-[13px] leading-5 text-muted-foreground">
        {tr("المدفوعات دي بتتخصم من رصيد المتجر وبتظهر كمان في")}{" "}
        <Link href="/balance" className="text-primary hover:underline">
          {tr("سجل الرصيد")}
        </Link>
        .
      </p>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="flex flex-col bg-card px-5 py-4">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-[28px] leading-[34px] font-bold tabular-nums">{value}</dd>
      <dd className="truncate text-[12px] text-muted-foreground">{hint}</dd>
    </div>
  );
}
