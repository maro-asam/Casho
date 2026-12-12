import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowLeftRight, ChevronLeft, Plus, SearchX } from "lucide-react";

import { GetTransfersAction } from "@/actions/inventory/transfers.actions";
import {
  LargeTitle,
  Pager,
  Segmented,
  SelectFilter,
  StatusText,
  Unavailable,
  appleButton,
  readPage,
  readParam,
  type SearchParamsRecord,
} from "@/components/saas-page";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { TRANSFER_STATUS_META, personName, transferRef } from "./_components/transfer-meta";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("تحويلات المخزون") };
}

const PAGE_SIZE = 20;
const BASE_PATH = "/inventory/transfers";
const nf = lazyIntl.number();
const dateFormat = lazyIntl.date({ day: "numeric", month: "short", timeZone: "Africa/Cairo" });

export default async function TransfersPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const filter = readParam(params, "status");
  const branchId = readParam(params, "branch");

  const data = await GetTransfersAction({ page: readPage(params), pageSize: PAGE_SIZE, filter, branchId });
  const validBranch = data.branches.some((b) => b.id === branchId);
  const hasFilters = Boolean(filter || validBranch);

  const subtitle = data.isOwner
    ? data.counts.awaiting
      ? tr("{0} طلب مستني موافقتك. البضاعة مبتتحركش من الفرع غير لما توافق.", nf.format(data.counts.awaiting))
      : tr("انقل بضاعة بين فروعك. اللي يطلبه فريقك بيستنى موافقتك قبل ما يتنفّذ.")
    : tr("اطلب نقل بضاعة بين الفروع. التحويل بيتنفّذ بعد موافقة صاحب المتجر.");

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        title={tr("تحويلات المخزون")}
        subtitle={subtitle}
        actions={
          data.canRequest && (
            <Link href={`${BASE_PATH}/new`} className={appleButton.filled}>
              <Plus className="size-4" strokeWidth={2.4} />
              {tr("تحويل جديد")}
            </Link>
          )
        }
      />

      {data.all === 0 ? (
        <div className="apple-card">
          <Unavailable
            icon={ArrowLeftRight}
            title={tr("مفيش تحويلات لسه")}
            description={
              data.isOwner
                ? tr("لما فرع يحتاج بضاعة من فرع تاني، اعمل تحويل من هنا. ولو حد من فريقك طلب تحويل هيوصلك إشعار توافق عليه.")
                : tr("لما فرعك يحتاج بضاعة من فرع تاني اطلب تحويل، وصاحب المتجر هيوافق عليه.")
            }
            action={
              data.canRequest && (
                <Link href={`${BASE_PATH}/new`} className={appleButton.tinted}>
                  {tr("اطلب تحويل")}
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          <Segmented
            label={tr("حالة التحويل")}
            param="status"
            basePath={BASE_PATH}
            searchParams={params}
            segments={[
              { label: tr("الكل"), count: data.all },
              { label: data.isOwner ? tr("مستني موافقتك") : tr("مستني الموافقة"), value: "awaiting", count: data.counts.awaiting },
              { label: tr("في الطريق"), value: "transit", count: data.counts.transit },
              { label: tr("اتسلّم"), value: "done", count: data.counts.done },
              { label: tr("اترفض أو اتلغى"), value: "closed", count: data.counts.closed },
            ]}
          />

          <section className="apple-card overflow-hidden">
            {data.branches.length > 1 && (
              <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-end sm:px-5">
                <SelectFilter
                  label={tr("الفرع")}
                  param="branch"
                  allLabel={tr("كل الفروع")}
                  className="h-9 rounded-full border-0 bg-muted text-[15px] shadow-none sm:w-48"
                  options={data.branches.map((b) => ({ value: b.id, label: b.name }))}
                />
              </div>
            )}

            {data.items.length === 0 ? (
              <Unavailable
                icon={SearchX}
                title={filter === "awaiting" && !validBranch ? tr("مفيش طلبات مستنية") : tr("مفيش تحويلات بالفلاتر دي")}
                description={filter === "awaiting" && !validBranch ? tr("كل طلبات التحويل اتاخد فيها قرار.") : undefined}
                className={data.branches.length > 1 ? "border-t-[0.5px] border-border" : undefined}
                action={
                  hasFilters && (
                    <Link href={BASE_PATH} className={appleButton.tinted}>
                      {tr("مسح الفلاتر")}
                    </Link>
                  )
                }
              />
            ) : (
              <ul className="apple-rows [--row-inset:68px]">
                {data.items.map((t) => {
                  const status = TRANSFER_STATUS_META[t.status];
                  return (
                    <li key={t.id} className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 sm:px-5">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                        <ArrowLeftRight className="size-[18px]" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`${BASE_PATH}/${t.id}`}
                          className="flex min-w-0 items-center gap-1.5 text-[15px] leading-5 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                        >
                          <span className="truncate">{t.fromBranch.name}</span>
                          <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground ltr:-scale-x-100" strokeWidth={2} />
                          <span className="truncate">{t.toBranch.name}</span>
                        </Link>
                        <p className="truncate text-[13px] text-muted-foreground">
                          <span className="font-mono text-[12px]" dir="ltr">
                            {transferRef(t.id)}
                          </span>{" "}
                          · {dateFormat.format(t.createdAt)} · {personName(t.createdBy)}
                        </p>
                      </div>
                      <div className="hidden shrink-0 text-end sm:block">
                        <p className="text-[15px] tabular-nums">{tr("{0} قطعة", nf.format(t.units))}</p>
                        <p className="text-[13px] text-muted-foreground">{tr("{0} صنف", nf.format(t.lines))}</p>
                      </div>
                      <div className="w-28 shrink-0 text-end">
                        <StatusText tone={status.tone}>{status.label}</StatusText>
                      </div>
                      <ChevronLeft className="size-4 shrink-0 text-(--label-3) ltr:-scale-x-100" strokeWidth={2.4} />
                    </li>
                  );
                })}
              </ul>
            )}

            {data.total > 0 && (
              <div className="border-t-[0.5px] border-border">
                <Pager page={data.page} pageSize={PAGE_SIZE} total={data.total} basePath={BASE_PATH} searchParams={params} noun={tr("تحويل")} />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
