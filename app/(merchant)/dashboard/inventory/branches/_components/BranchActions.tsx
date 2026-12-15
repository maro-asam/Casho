"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreditCard, Loader2, MoreHorizontal, Pencil, Power, Star, Trash2, Wallet } from "lucide-react";
import type { BranchBillingInterval } from "@prisma/client";

import { DeleteBranchAction, PayBranchAction, SetDefaultBranchAction, UpdateBranchAction } from "@/actions/inventory/branches.actions";
import { appleButton, appleMenu } from "@/components/saas-page";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";
import { egp, priceLine } from "./branch-meta";

export type BranchRowView = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  isDefault: boolean;
  isActive: boolean;
  /** Paid for now, so it may be switched on. */
  canActivate: boolean;
  needsPayment: boolean;
  price: number;
  interval: BranchBillingInterval | null;
  billed: boolean;
};

type Wallet = { balance: number; cardAvailable: boolean; minCard: number };
type Open = "edit" | "pay" | "delete" | "deactivate" | null;
type Result = { ok: boolean; message?: string; checkoutUrl?: string };

const field =
  "h-11 w-full rounded-[12px] bg-(--fill-3) px-3.5 text-[15px] placeholder:text-(--label-3) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function BranchActions({ branch, isOwner, canEdit, wallet }: { branch: BranchRowView; isOwner: boolean; canEdit: boolean; wallet: Wallet }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState<Open>(null);
  const [name, setName] = useState(branch.name);
  const [address, setAddress] = useState(branch.address ?? "");
  const [phone, setPhone] = useState(branch.phone ?? "");

  function run(task: () => Promise<Result>) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) return void toast.error(trv(result.message ?? tr("حدث خطأ")));
      if (result.checkoutUrl) return void window.location.assign(result.checkoutUrl);
      if (result.message) toast.success(trv(result.message));
      setOpen(null);
      router.refresh();
    });
  }

  if (!isOwner && !canEdit) return null;

  const covers = wallet.balance >= branch.price;
  const shortfall = Math.max(0, branch.price - wallet.balance);
  const cardAmount = Math.max(wallet.minCard, Math.ceil(shortfall / 100) * 100);
  const monthlyBilled = branch.billed && branch.interval === "MONTHLY";

  return (
    <>
      {isOwner && branch.needsPayment && (
        <button type="button" className={cn(appleButton.tinted, "relative z-10 text-primary")} onClick={() => setOpen("pay")} disabled={pending}>
          {tr("ادفع")}
        </button>
      )}
      <DropdownMenu dir={tdir()}>
        <DropdownMenuTrigger asChild>
          <button type="button" className={appleButton.more} aria-label={tr("خيارات {0}", branch.name)} disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" strokeWidth={2.4} />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={appleMenu}>
          <DropdownMenuItem onClick={() => setOpen("edit")}>
            <Pencil className="size-4" />
            {tr("تعديل البيانات")}
          </DropdownMenuItem>
          {isOwner && branch.needsPayment && (
            <DropdownMenuItem onClick={() => setOpen("pay")}>
              <Wallet className="size-4" />
              {tr("ادفع وشغّل الفرع")}
            </DropdownMenuItem>
          )}
          {isOwner && !branch.isDefault && branch.isActive && !monthlyBilled && (
            <DropdownMenuItem onClick={() => run(() => SetDefaultBranchAction(branch.id))}>
              <Star className="size-4" />
              {tr("خليه الفرع الرئيسي")}
            </DropdownMenuItem>
          )}
          {isOwner && !branch.isDefault && (branch.isActive || branch.canActivate) && (
            <DropdownMenuItem onClick={() => (branch.isActive ? setOpen("deactivate") : run(() => UpdateBranchAction(branch.id, { isActive: true })))}>
              <Power className="size-4" />
              {branch.isActive ? tr("إيقاف الفرع") : tr("تشغيل الفرع")}
            </DropdownMenuItem>
          )}
          {isOwner && !branch.isDefault && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setOpen("delete")}>
                <Trash2 className="size-4" />
                {tr("حذف")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "edit"} onOpenChange={(o) => !o && !pending && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("بيانات الفرع")}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => UpdateBranchAction(branch.id, { name, address, phone }));
            }}
          >
            <label className="block space-y-1.5">
              <span className="text-[13px] text-muted-foreground">{tr("اسم الفرع")}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={field} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] text-muted-foreground">{tr("العنوان")}</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} className={field} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] text-muted-foreground">{tr("الموبايل")}</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} dir="ltr" className={cn(field, "text-start")} />
            </label>
            <DialogFooter className="gap-2 pt-2 sm:gap-2">
              <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
                {tr("رجوع")}
              </button>
              <button type="submit" className={cn(appleButton.filled, "h-9 px-4 text-sm")} disabled={pending || !name.trim()}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                {tr("حفظ")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "pay"} onOpenChange={(o) => !o && !pending && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("ادفع «{0}»", branch.name)}</DialogTitle>
            <DialogDescription>
              {branch.interval === "MONTHLY"
                ? tr("الدفع بيشغّل الفرع شهر، وبعدها بيتجدد من رصيدك كل شهر.")
                : tr("بتدفعها مرة واحدة والفرع يشتغل على طول.")}
            </DialogDescription>
          </DialogHeader>
          <dl className="apple-rows overflow-hidden rounded-[14px] bg-(--fill-3) [--row-inset:16px]">
            <div className="flex items-center justify-between px-4 py-3 text-[15px]">
              <dt>{branch.interval === "MONTHLY" ? tr("اشتراك الفرع") : tr("رسوم الفرع")}</dt>
              <dd className="font-semibold tabular-nums">{priceLine(branch.price, branch.interval)}</dd>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-[15px]">
              <dt className="text-muted-foreground">{tr("رصيدك دلوقتي")}</dt>
              <dd className="tabular-nums">{egp(wallet.balance)}</dd>
            </div>
            {!covers && (
              <div className="flex items-center justify-between px-4 py-3 text-[15px]">
                <dt className="text-muted-foreground">{tr("ناقصك")}</dt>
                <dd className="font-semibold text-(--sys-orange) tabular-nums">{egp(shortfall)}</dd>
              </div>
            )}
          </dl>
          <div className="flex flex-col gap-2">
            {covers ? (
              <button type="button" className={cn(appleButton.filled, "w-full")} disabled={pending} onClick={() => run(() => PayBranchAction(branch.id, "balance"))}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Wallet className="size-4" />}
                {tr("ادفع {0} من الرصيد", egp(branch.price))}
              </button>
            ) : wallet.cardAvailable ? (
              <button type="button" className={cn(appleButton.filled, "w-full")} disabled={pending} onClick={() => run(() => PayBranchAction(branch.id, "card"))}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
                {tr("ادفع {0} بالكارت أو المحفظة", egp(cardAmount))}
              </button>
            ) : (
              <Link href="/balance/topup" className={cn(appleButton.filled, "w-full")}>
                <Wallet className="size-4" />
                {tr("اشحن رصيدك الأول")}
              </Link>
            )}
            <button type="button" className={cn(appleButton.plain, "mx-0 h-10 w-full")} disabled={pending} onClick={() => setOpen(null)}>
              {tr("مش دلوقتي")}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "deactivate"} onOpenChange={(o) => !o && !pending && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("توقف «{0}»؟", branch.name)}</DialogTitle>
            <DialogDescription>
              {monthlyBilled
                ? tr("الكاشير والتحويلات بتقف فيه، والتجديد الشهري بيتوقف. تقدر تشغّله تاني من غير دفع لحد ما الشهر المدفوع يخلص.")
                : tr("الكاشير والتحويلات بتقف فيه، ومخزونه وسجله بيفضلوا زي ما هما. تقدر تشغّله تاني في أي وقت.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button type="button" className={appleButton.destructiveFilled} disabled={pending} onClick={() => run(() => UpdateBranchAction(branch.id, { isActive: false }))}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("إيقاف")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "delete"} onOpenChange={(o) => !o && !pending && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("تحذف «{0}»؟", branch.name)}</DialogTitle>
            <DialogDescription>
              {tr("الحذف للفروع الفاضية بس (من غير حركات ولا مخزون ولا مدفوعات). غير كده اقفله بدل ما تحذفه عشان السجل يفضل محفوظ.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button type="button" className={appleButton.destructiveFilled} disabled={pending} onClick={() => run(() => DeleteBranchAction(branch.id))}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("حذف")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
