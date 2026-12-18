"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmOrderDepositAction } from "@/actions/store/orders.actions";
import { appleButton } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { tr, trv } from "@/lib/i18n/dashboard";

/** "The deposit arrived": the courier then collects only the rest. Asks once before saving. */
export function ConfirmDepositButton({ orderId, storeId, amountLabel }: { orderId: string; storeId: string; amountLabel: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);

  function run() {
    start(async () => {
      const result = await ConfirmOrderDepositAction(orderId, storeId).catch(() => null);
      if (result?.success) {
        toast.success(trv(result.message));
        setConfirming(false);
        router.refresh();
      } else {
        toast.error(result ? trv(result.message) : tr("مقدرناش نحفظ. جرّب تاني."));
      }
    });
  }

  return confirming ? (
    <div className="space-y-2">
      <p className="text-[13px] leading-5 text-muted-foreground">{tr("اتأكدت إن {0} وصلوك فعلاً؟", amountLabel)}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={cn(appleButton.tinted, "text-primary")} onClick={() => setConfirming(false)} disabled={pending}>
          {tr("رجوع")}
        </button>
        <button type="button" className={appleButton.filled} onClick={run} disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
          {tr("أيوه وصل")}
        </button>
      </div>
    </div>
  ) : (
    <button type="button" className={cn(appleButton.filled, "w-full")} onClick={() => setConfirming(true)}>
      <CheckCircle2 className="size-4" />
      {tr("العربون وصل")}
    </button>
  );
}
