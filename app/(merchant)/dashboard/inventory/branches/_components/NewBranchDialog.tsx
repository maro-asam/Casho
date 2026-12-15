"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreditCard, Loader2, Plus, Wallet } from "lucide-react";
import type { BranchBillingInterval } from "@prisma/client";

import { CreateBranchAction } from "@/actions/inventory/branches.actions";
import { appleButton } from "@/components/saas-page";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";
import { egp, priceLine } from "./branch-meta";

export type BranchPricingView = {
  price: number;
  interval: BranchBillingInterval;
  balance: number;
  cardAvailable: boolean;
  minCard: number;
};

const field =
  "h-11 w-full rounded-[12px] bg-(--fill-3) px-3.5 text-[15px] placeholder:text-(--label-3) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const newRequestId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function NewBranchDialog({ pricing, triggerClassName }: { pricing: BranchPricingView; triggerClassName?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"details" | "confirm">("details");
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  // One id per form: a double click or a retried request never opens two branches.
  const [requestId, setRequestId] = useState(newRequestId);

  const covers = pricing.balance >= pricing.price;
  const shortfall = Math.max(0, pricing.price - pricing.balance);
  const cardAmount = Math.max(pricing.minCard, Math.ceil(shortfall / 100) * 100);
  const free = pricing.price === 0;

  function reset() {
    setStep("details");
    setName("");
    setAddress("");
    setPhone("");
    setRequestId(newRequestId());
  }

  function next() {
    if (!name.trim()) return void toast.error(tr("اسم الفرع مطلوب"));
    if (free) return submit("later");
    setStep("confirm");
  }

  function submit(pay: "balance" | "card" | "later") {
    startTransition(async () => {
      const result = await CreateBranchAction({
        name,
        address,
        phone,
        requestId,
        confirmedPrice: pricing.price,
        confirmedInterval: pricing.interval,
        pay,
      });
      if (!result.ok) {
        toast.error(trv(result.message));
        if (result.code === "PRICE_CHANGED") {
          // Show the new price; the owner confirms again.
          setRequestId(newRequestId());
          router.refresh();
        }
        return;
      }
      if (result.checkoutUrl) {
        toast.message(trv(result.message));
        window.location.assign(result.checkoutUrl);
        return;
      }
      if (result.state === "active") toast.success(trv(result.message));
      else toast.message(trv(result.message));
      setOpen(false);
      reset();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (pending) return;
        setOpen(o);
        if (!o) setStep("details");
      }}
    >
      <DialogTrigger asChild>
        <button type="button" className={triggerClassName ?? appleButton.filled}>
          <Plus className="size-4" strokeWidth={2.4} />
          {tr("فرع جديد")}
        </button>
      </DialogTrigger>
      <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
        {step === "details" ? (
          <>
            <DialogHeader>
              <DialogTitle>{tr("فرع جديد")}</DialogTitle>
              <DialogDescription>
                {free
                  ? tr("الفرع بيبقى ليه مخزونه وورديّاته ومبيعات الكاشير بتاعته.")
                  : tr("الفرع الإضافي بـ {0}. هتشوف التكلفة قبل ما تدفع.", priceLine(pricing.price, pricing.interval))}
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              <label className="block space-y-1.5">
                <span className="text-[13px] text-muted-foreground">{tr("اسم الفرع")}</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus placeholder={tr("مثال: فرع المعادي")} className={field} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[13px] text-muted-foreground">{tr("العنوان")}</span>
                <input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} placeholder={tr("اختياري")} className={field} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[13px] text-muted-foreground">{tr("الموبايل")}</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} placeholder="01xxxxxxxxx" dir="ltr" className={cn(field, "text-start")} />
              </label>
              <DialogFooter className="gap-2 pt-2 sm:gap-2">
                <button type="button" className={appleButton.tinted} onClick={() => setOpen(false)} disabled={pending}>
                  {tr("إلغاء")}
                </button>
                <button type="submit" className={cn(appleButton.filled, "h-9 px-4 text-sm")} disabled={pending}>
                  {pending && <Loader2 className="size-4 animate-spin" />}
                  {free ? tr("إضافة") : tr("التالي")}
                </button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{tr("تأكيد فتح «{0}»", name.trim())}</DialogTitle>
              <DialogDescription>
                {pricing.interval === "MONTHLY"
                  ? tr("اشتراك شهري بيتجدد من رصيدك في نفس اليوم كل شهر. هنفكّرك قبلها بـ ٣ أيام لو الرصيد مش مكفّي، ولو ما اتشحنش الفرع بيتوقف لحد ما تشحن.")
                  : tr("بتدفعها مرة واحدة والفرع يفضل شغال.")}
              </DialogDescription>
            </DialogHeader>

            <dl className="apple-rows overflow-hidden rounded-[14px] bg-(--fill-3) [--row-inset:16px]">
              <div className="flex items-center justify-between px-4 py-3 text-[15px]">
                <dt>{pricing.interval === "MONTHLY" ? tr("اشتراك الفرع") : tr("رسوم الفرع")}</dt>
                <dd className="font-semibold tabular-nums">{priceLine(pricing.price, pricing.interval)}</dd>
              </div>
              <div className="flex items-center justify-between px-4 py-3 text-[15px]">
                <dt className="text-muted-foreground">{tr("رصيدك دلوقتي")}</dt>
                <dd className="tabular-nums">{egp(pricing.balance)}</dd>
              </div>
              {covers ? (
                <div className="flex items-center justify-between px-4 py-3 text-[15px]">
                  <dt className="text-muted-foreground">{tr("بعد الدفع")}</dt>
                  <dd className="tabular-nums">{egp(pricing.balance - pricing.price)}</dd>
                </div>
              ) : (
                <div className="flex items-center justify-between px-4 py-3 text-[15px]">
                  <dt className="text-muted-foreground">{tr("ناقصك")}</dt>
                  <dd className="font-semibold text-(--sys-orange) tabular-nums">{egp(shortfall)}</dd>
                </div>
              )}
            </dl>

            <p className="text-[13px] leading-5 text-muted-foreground">
              {tr("الفرع بيشتغل بعد ما الدفع يتأكد بس. المبلغ بيتسجل في سجل رصيدك وفي سجل مدفوعات الفروع.")}
            </p>

            <div className="flex flex-col gap-2">
              {covers ? (
                <button type="button" className={cn(appleButton.filled, "w-full")} disabled={pending} onClick={() => submit("balance")}>
                  {pending ? <Loader2 className="size-4 animate-spin" /> : <Wallet className="size-4" />}
                  {tr("ادفع {0} من الرصيد وافتح الفرع", egp(pricing.price))}
                </button>
              ) : pricing.cardAvailable ? (
                <>
                  <button type="button" className={cn(appleButton.filled, "w-full")} disabled={pending} onClick={() => submit("card")}>
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
                    {tr("ادفع {0} بالكارت أو المحفظة", egp(cardAmount))}
                  </button>
                  {cardAmount > shortfall && (
                    <p className="text-center text-[12px] text-muted-foreground">
                      {tr("أقل شحن {0}، والباقي بيفضل في رصيدك.", egp(pricing.minCard))}
                    </p>
                  )}
                </>
              ) : (
                <Link href="/balance/topup" className={cn(appleButton.filled, "w-full")}>
                  <Wallet className="size-4" />
                  {tr("اشحن رصيدك الأول")}
                </Link>
              )}
              {!covers && (
                <button type="button" className={cn(appleButton.tinted, "h-11 w-full")} disabled={pending} onClick={() => submit("later")}>
                  {tr("افتحه دلوقتي وادفع بعدين")}
                </button>
              )}
              <button type="button" className={cn(appleButton.plain, "mx-0 h-10 w-full")} disabled={pending} onClick={() => setStep("details")}>
                {tr("رجوع")}
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
