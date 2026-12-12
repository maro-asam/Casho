"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2, PackageCheck, X } from "lucide-react";
import type { TransferStatus } from "@prisma/client";

import {
  ApproveTransferAction,
  CancelTransferAction,
  ReceiveTransferAction,
  RejectTransferAction,
} from "@/actions/inventory/transfers.actions";
import { appleButton } from "@/components/saas-page";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { lazyIntl, tdir, tr, trv } from "@/lib/i18n/dashboard";

const nf = lazyIntl.number();

export type WorkflowLine = {
  id: string;
  name: string;
  requested: number;
  shipped: number;
  received: number;
  available: number;
};

type Props = {
  transferId: string;
  status: TransferStatus;
  fromName: string;
  toName: string;
  /** Date labels, formatted on the server. */
  requestedLabel: string;
  shippedLabel: string | null;
  receivedLabel: string | null;
  closedLabel: string | null;
  rejectionReason: string | null;
  lines: WorkflowLine[];
  can: { decide: boolean; cancel: boolean; receive: boolean };
  isOwner: boolean;
};

type Dialogs = "approve" | "reject" | "cancel" | "receive" | null;

export function TransferWorkflow(props: Props) {
  const { transferId, status, fromName, toName, lines, can } = props;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState<Dialogs>(null);
  const [receiveNow, setReceiveNow] = useState(false);
  const [reason, setReason] = useState("");
  const [arrived, setArrived] = useState<Record<string, number>>(() =>
    Object.fromEntries(lines.map((l) => [l.id, Math.max(0, l.shipped - l.received)])),
  );

  const awaiting = status === "PENDING" || status === "APPROVED";
  const short = lines.filter((l) => l.available < l.requested);
  const closed = status === "REJECTED" || status === "CANCELLED";

  const steps = [
    { key: "requested", label: tr("الطلب"), hint: props.requestedLabel },
    { key: "approved", label: tr("الموافقة"), hint: props.shippedLabel },
    { key: "transit", label: tr("في الطريق"), hint: null },
    { key: "received", label: tr("اتسلّم"), hint: props.receivedLabel },
  ];
  const current = awaiting ? 0 : status === "SHIPPED" ? 2 : status === "RECEIVED" ? 3 : 0;

  function run(task: () => Promise<{ ok: true } | { ok: false; message: string }>, success: string) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) {
        toast.error(trv(result.message));
        return;
      }
      toast.success(success);
      setOpen(null);
      router.refresh();
    });
  }

  const summary = awaiting
    ? props.isOwner
      ? short.length
        ? tr("{0} صنف مش متوفر بالكمية المطلوبة في {1} دلوقتي.", nf.format(short.length), fromName)
        : tr("الموافقة هتخصم الكميات من {0} وتبعتها لـ {1}.", fromName, toName)
      : tr("مستني موافقة صاحب المتجر. مفيش بضاعة اتحركت لسه.")
    : status === "SHIPPED"
      ? tr("البضاعة خرجت من {0} ومستنية تتسلّم في {1}.", fromName, toName)
      : status === "RECEIVED"
        ? tr("البضاعة وصلت {0} واتضافت لمخزونه.", toName)
        : status === "REJECTED"
          ? tr("صاحب المتجر رفض الطلب ده. مفيش بضاعة اتحركت.")
          : tr("الطلب ده اتلغى قبل ما يتنفّذ. مفيش بضاعة اتحركت.");

  const remaining = lines.reduce((n, l) => n + Math.max(0, l.shipped - l.received), 0);

  return (
    <section aria-labelledby="transfer-workflow-title" className="apple-card overflow-hidden">
      <div className="flex flex-col gap-4 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-0.5">
          <h2 id="transfer-workflow-title" className="text-[17px] leading-[22px] font-semibold ltr:tracking-[-0.01em]">
            {tr("حالة التحويل")}
          </h2>
          <p className={cn("text-[13px] leading-[18px]", awaiting && props.isOwner && short.length ? "text-(--sys-orange)" : "text-muted-foreground")}>
            {summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can.cancel && !can.decide && (
            <button type="button" className={appleButton.destructive} onClick={() => setOpen("cancel")} disabled={pending}>
              {tr("إلغاء الطلب")}
            </button>
          )}
          {can.decide && (
            <>
              <button type="button" className={appleButton.destructive} onClick={() => setOpen("reject")} disabled={pending}>
                <X className="size-4" strokeWidth={2.4} />
                {tr("رفض")}
              </button>
              <button
                type="button"
                className={cn(appleButton.filled, "h-9 px-4")}
                onClick={() => setOpen("approve")}
                disabled={pending || short.length > 0}
              >
                <Check className="size-4" strokeWidth={2.4} />
                {tr("موافقة")}
              </button>
            </>
          )}
          {can.receive && (
            <button type="button" className={cn(appleButton.filled, "h-9 px-4")} onClick={() => setOpen("receive")} disabled={pending}>
              <PackageCheck className="size-4" strokeWidth={2.2} />
              {tr("استلام البضاعة")}
            </button>
          )}
        </div>
      </div>

      {closed ? (
        <div className="px-5 pt-4 pb-5">
          <div className="rounded-xl bg-muted px-4 py-3 text-[15px]">
            <p className="font-medium">
              {status === "REJECTED" ? tr("اترفض") : tr("اتلغى")}
              {props.closedLabel && <span className="font-normal text-muted-foreground"> · {props.closedLabel}</span>}
            </p>
            {props.rejectionReason && <p className="mt-1 text-muted-foreground">{tr("السبب: {0}", props.rejectionReason)}</p>}
          </div>
        </div>
      ) : (
        <ol className="flex items-start px-5 pt-6 pb-5" aria-label={tr("مراحل التحويل")}>
          {steps.map((step, i) => {
            const done = i <= current;
            const isCurrent = i === current;
            return (
              <li key={step.key} className="flex min-w-0 flex-1 flex-col gap-2.5 last:flex-none" aria-current={isCurrent ? "step" : undefined}>
                <div className="flex items-center">
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold transition-colors duration-300 ease-(--ease-apple)",
                      done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                      isCurrent && "ring-4 ring-primary/15",
                    )}
                  >
                    {done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                  </span>
                  {i < steps.length - 1 && (
                    <span aria-hidden className={cn("mx-2 h-[3px] flex-1 rounded-full", i < current ? "bg-primary" : "bg-muted")} />
                  )}
                </div>
                <div className="min-w-0 pe-2">
                  <p className={cn("text-[15px] leading-5", isCurrent ? "font-semibold" : done ? "" : "text-muted-foreground")}>{step.label}</p>
                  {done && step.hint && <p className="truncate text-[12px] text-muted-foreground">{step.hint}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Approve */}
      <Dialog open={open === "approve"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("توافق على التحويل؟")}</DialogTitle>
            <DialogDescription>
              {tr("هيتخصم {0} قطعة من {1} دلوقتي وتبقى في الطريق لـ {2}.", nf.format(lines.reduce((n, l) => n + l.requested, 0)), fromName, toName)}
            </DialogDescription>
          </DialogHeader>
          <label className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3 text-[15px]">
            <span>
              {tr("البضاعة وصلت {0} خلاص", toName)}
              <span className="block text-[13px] text-muted-foreground">{tr("هتتضاف لمخزون الفرع على طول من غير خطوة استلام.")}</span>
            </span>
            <Switch checked={receiveNow} onCheckedChange={setReceiveNow} />
          </label>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button
              type="button"
              className={cn(appleButton.filled, "h-9 px-4")}
              disabled={pending}
              onClick={() =>
                run(
                  () => ApproveTransferAction(transferId, { receiveNow }),
                  receiveNow ? tr("اتوافق على التحويل واتسلّم") : tr("اتوافق على التحويل والبضاعة في الطريق"),
                )
              }
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("موافقة")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject */}
      <Dialog open={open === "reject"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("ترفض طلب التحويل؟")}</DialogTitle>
            <DialogDescription>{tr("مفيش بضاعة هتتحرك، واللي طلبه هيوصله إشعار بالرفض.")}</DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder={tr("السبب (اختياري) — هيظهر للي طلب التحويل")}
            className="rounded-xl border-0 bg-muted text-[15px]"
          />
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button
              type="button"
              className={appleButton.destructiveFilled}
              disabled={pending}
              onClick={() => run(() => RejectTransferAction(transferId, reason), tr("اترفض طلب التحويل"))}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("رفض")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel (the requester) */}
      <Dialog open={open === "cancel"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("تلغي طلب التحويل؟")}</DialogTitle>
            <DialogDescription>{tr("الطلب هيتقفل ومش هيوصل لصاحب المتجر. تقدر تطلب تحويل جديد بعدين.")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button
              type="button"
              className={appleButton.destructiveFilled}
              disabled={pending}
              onClick={() => run(() => CancelTransferAction(transferId), tr("اتلغى طلب التحويل"))}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("إلغاء الطلب")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receive */}
      <Dialog open={open === "receive"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{tr("استلام في {0}", toName)}</DialogTitle>
            <DialogDescription>
              {tr("اكتب اللي وصل فعلاً. لو جزء بس وصل، الباقي يفضل في الطريق لحد ما تستلمه.")}
            </DialogDescription>
          </DialogHeader>
          <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto rounded-xl bg-muted">
            {lines
              .filter((l) => l.shipped > l.received)
              .map((l) => {
                const max = l.shipped - l.received;
                return (
                  <li key={l.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px]">{l.name}</p>
                      <p className="text-[13px] text-muted-foreground">{tr("باقي {0} من {1}", nf.format(max), nf.format(l.shipped))}</p>
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={max}
                      value={arrived[l.id] ?? 0}
                      aria-label={tr("الكمية اللي وصلت من {0}", l.name)}
                      onChange={(e) => {
                        const v = Math.min(max, Math.max(0, Math.floor(Number(e.target.value) || 0)));
                        setArrived((prev) => ({ ...prev, [l.id]: v }));
                      }}
                      className="h-9 w-20 rounded-[10px] border-0 bg-card text-center text-[15px] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </li>
                );
              })}
          </ul>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button
              type="button"
              className={cn(appleButton.filled, "h-9 px-4")}
              disabled={pending || Object.values(arrived).every((v) => !v)}
              onClick={() => {
                const items = Object.entries(arrived)
                  .filter(([, q]) => q > 0)
                  .map(([itemId, receivedQuantity]) => ({ itemId, receivedQuantity }));
                const all = items.reduce((n, i) => n + i.receivedQuantity, 0) === remaining;
                run(() => ReceiveTransferAction({ transferId, receivedItems: items }), all ? tr("اتسلّم التحويل كله") : tr("اتسجّل اللي وصل"));
              }}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("تأكيد الاستلام")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
