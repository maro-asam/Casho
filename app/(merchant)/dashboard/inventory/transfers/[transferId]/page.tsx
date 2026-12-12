import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, Package } from "lucide-react";

import { GetTransferDetailAction } from "@/actions/inventory/transfers.actions";
import { Card, LargeTitle, Row, Rows, Tag } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { TRANSFER_STATUS_META, personName, transferRef } from "../_components/transfer-meta";
import { TransferWorkflow } from "./_components/transfer-workflow";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("تحويل مخزون") };
}

const nf = lazyIntl.number();
const longDate = lazyIntl.date({ day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Cairo" });
const shortDate = lazyIntl.date({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

type HistoryEntry = NonNullable<Awaited<ReturnType<typeof GetTransferDetailAction>>>["history"][number];

function historyLabel(h: HistoryEntry) {
  switch (h.action) {
    case "transfer.requested":
      return tr("طلب التحويل");
    case "transfer.approved":
      return h.receivedNow ? tr("وافق واتسلّم على طول") : tr("وافق والبضاعة خرجت");
    case "transfer.rejected":
      return tr("رفض الطلب");
    case "transfer.cancelled":
      return tr("لغى الطلب");
    case "transfer.received":
      return h.complete ? tr("استلم البضاعة") : tr("استلم جزء ({0} قطعة)", nf.format(h.units ?? 0));
    default:
      return h.action;
  }
}

export default async function TransferDetailPage({ params }: { params: Promise<{ transferId: string }> }) {
  await loadDashboardLocale();
  const { transferId } = await params;
  const transfer = await GetTransferDetailAction(transferId);
  if (!transfer) notFound();

  const status = TRANSFER_STATUS_META[transfer.status];
  const awaiting = transfer.status === "PENDING" || transfer.status === "APPROVED";
  const units = transfer.items.reduce((n, i) => n + i.requestedQuantity, 0);
  const closedAt = transfer.rejectedAt ?? transfer.cancelledAt;

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        eyebrow={
          <Link
            href="/inventory/transfers"
            className="apple-press -ms-1.5 mb-1 inline-flex h-8 items-center gap-0.5 rounded-full pe-2.5 ps-1 text-[15px] text-primary hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="size-5 ltr:-scale-x-100" strokeWidth={2.2} />
            {tr("التحويلات")}
          </Link>
        }
        title={
          <>
            {tr("تحويل")}{" "}
            <span className="font-mono" dir="ltr">
              {transferRef(transfer.id)}
            </span>
          </>
        }
        subtitle={tr("{0} · {1} قطعة في {2} صنف", longDate.format(transfer.createdAt), nf.format(units), nf.format(transfer.items.length))}
      >
        <div className="flex flex-wrap items-center gap-1.5 pt-2">
          <Tag tone={status.tone}>{awaiting && transfer.isOwner ? tr("مستني موافقتك") : status.label}</Tag>
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-card px-2.5 text-[12px] font-medium text-foreground/80">
            {transfer.fromBranch.name}
            <ArrowLeft className="size-3 text-muted-foreground ltr:-scale-x-100" strokeWidth={2.2} />
            {transfer.toBranch.name}
          </span>
        </div>
      </LargeTitle>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <TransferWorkflow
            transferId={transfer.id}
            status={transfer.status}
            fromName={transfer.fromBranch.name}
            toName={transfer.toBranch.name}
            requestedLabel={shortDate.format(transfer.createdAt)}
            shippedLabel={transfer.shippedAt ? shortDate.format(transfer.shippedAt) : null}
            receivedLabel={transfer.receivedAt ? shortDate.format(transfer.receivedAt) : null}
            closedLabel={closedAt ? shortDate.format(closedAt) : null}
            rejectionReason={transfer.rejectionReason}
            isOwner={transfer.isOwner}
            can={transfer.can}
            lines={transfer.items.map((i) => ({
              id: i.id,
              name: i.variant ? `${i.product.name} — ${i.variant.name}` : i.product.name,
              requested: i.requestedQuantity,
              shipped: i.shippedQuantity,
              received: i.receivedQuantity,
              available: i.available,
            }))}
          />

          <Card
            title={tr("المنتجات")}
            subtitle={
              awaiting
                ? tr("المتاح في {0} دلوقتي جنب كل صنف", transfer.fromBranch.name)
                : tr("اللي خرج من {0} واللي اتسلّم في {1}", transfer.fromBranch.name, transfer.toBranch.name)
            }
          >
            <ul className="apple-rows [--row-inset:84px]">
              {transfer.items.map((item) => {
                const short = awaiting && item.available < item.requestedQuantity;
                return (
                  <li key={item.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {item.product.image ? (
                        <Image src={item.product.image} alt="" fill sizes="48px" className="object-cover" />
                      ) : (
                        <Package className="absolute inset-0 m-auto size-5 text-(--label-3)" strokeWidth={1.6} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] leading-5">{item.product.name}</p>
                      <p className="truncate text-[13px] text-muted-foreground">
                        {item.variant?.name ?? (item.product.sku ? <span dir="ltr">{item.product.sku}</span> : tr("بدون متغيّر"))}
                      </p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="text-[15px] font-semibold tabular-nums">{tr("{0} قطعة", nf.format(item.requestedQuantity))}</p>
                      {awaiting ? (
                        <p className={cn("text-[13px] tabular-nums", short ? "font-medium text-(--sys-red)" : "text-muted-foreground")}>
                          {short ? tr("متاح {0} بس", nf.format(item.available)) : tr("متاح {0}", nf.format(item.available))}
                        </p>
                      ) : transfer.status === "SHIPPED" || transfer.status === "RECEIVED" ? (
                        <p className="text-[13px] text-muted-foreground tabular-nums">
                          {tr("اتسلّم {0} من {1}", nf.format(item.receivedQuantity), nf.format(item.shippedQuantity))}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title={tr("التفاصيل")}>
            <Rows>
              <Row label={tr("من")}>{transfer.fromBranch.name}</Row>
              <Row label={tr("إلى")}>{transfer.toBranch.name}</Row>
              <Row label={tr("طلبه")}>{personName(transfer.createdBy)}</Row>
              {transfer.approvedBy && <Row label={tr("وافق عليه")}>{personName(transfer.approvedBy)}</Row>}
              {transfer.rejectedBy && <Row label={tr("رفضه")}>{personName(transfer.rejectedBy)}</Row>}
              {transfer.reference && (
                <Row label={tr("رقم مرجعي")}>
                  <span className="font-mono text-[13px]" dir="ltr">
                    {transfer.reference}
                  </span>
                </Row>
              )}
            </Rows>
            {transfer.notes && (
              <p className="border-t-[0.5px] border-border px-5 py-3 text-[15px] whitespace-pre-line text-muted-foreground">{transfer.notes}</p>
            )}
          </Card>

          {transfer.history.length > 0 && (
            <Card title={tr("السجل")} subtitle={tr("مين عمل إيه ومتى")}>
              <ol className="space-y-4 px-5 pb-5">
                {transfer.history.map((h, i) => (
                  <li key={h.id} className="relative flex gap-3">
                    <span aria-hidden className="relative mt-1.5 flex flex-col items-center">
                      <span className={cn("size-2.5 rounded-full", i === transfer.history.length - 1 ? "bg-primary" : "bg-(--sys-gray)")} />
                      {i < transfer.history.length - 1 && <span className="absolute top-3.5 h-[calc(100%+0.5rem)] w-px bg-border" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] leading-5">{historyLabel(h)}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {personName(h.actor)} · {shortDate.format(new Date(h.createdAt))}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
