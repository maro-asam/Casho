"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Link2, Loader2, MoreHorizontal, Pause, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { DeleteCouponAction, DuplicateCouponAction, SetCouponActiveAction } from "@/actions/coupons/coupons.actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { appleButton, appleMenu } from "@/components/saas-page";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { CouponAccess } from "./coupons-table";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";

/** Inline on/off — optimistic, rolls back on failure. */
export function CouponActiveSwitch({ couponId, code, isActive, disabled }: { couponId: string; code: string; isActive: boolean; disabled?: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState(isActive);
  const [pending, startTransition] = useTransition();

  return (
    <Switch
      checked={checked}
      disabled={pending || disabled}
      aria-label={tr("تشغيل {0}", code)}
      className="apple-switch relative z-10"
      onCheckedChange={(next) => {
        setChecked(next);
        startTransition(async () => {
          const result = await SetCouponActiveAction(couponId, next);
          if (!result.ok) {
            setChecked(!next);
            toast.error(trv(result.message));
            return;
          }
          toast.success(next ? tr("{0} شغّال", code) : tr("{0} اتوقف", code));
          router.refresh();
        });
      }}
    />
  );
}

type Props = {
  coupon: { id: string; code: string; usedCount: number; isActive: boolean; popupNames: string[] };
  editHref: string;
  shareUrl: string;
  access: CouponAccess;
};

export function CouponRowActions({ coupon, editHref, shareUrl, access }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const used = coupon.usedCount > 0;

  function copy(text: string, message: string) {
    navigator.clipboard?.writeText(text).then(() => toast.success(trv(message))).catch(() => toast.error(tr("مقدرناش ننسخ")));
  }

  function duplicate() {
    startTransition(async () => {
      const result = await DuplicateCouponAction(coupon.id);
      if (!result.ok) {
        toast.error(trv(result.message));
        return;
      }
      toast.success(tr("اتعملت نسخة (متوقفة) — عدّلها وشغّلها"));
      router.refresh();
    });
  }

  function remove() {
    startTransition(async () => {
      const result = used ? await SetCouponActiveAction(coupon.id, false) : await DeleteCouponAction(coupon.id);
      if (!result.ok) {
        toast.error(trv(result.message));
        return;
      }
      setConfirm(false);
      toast.success(used ? tr("{0} اتوقف", coupon.code) : tr("اتمسح {0}", coupon.code));
      router.refresh();
    });
  }

  return (
    <>
      <DropdownMenu dir={tdir()} modal={false}>
        <DropdownMenuTrigger asChild>
          <button type="button" disabled={pending} aria-label={tr("إجراءات {0}", coupon.code)} className={cn(appleButton.more, "size-8 bg-card")}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={appleMenu}>
          {access.edit && (
            <DropdownMenuItem asChild>
              <Link href={editHref} scroll={false}>
                <Pencil />
                {tr("تعديل")}
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => copy(shareUrl, tr("اتنسخ اللينك — الكود هيتطبق لوحده في السلة"))}>
            <Link2 />
            {tr("نسخ لينك بالكود")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => copy(coupon.code, tr("اتنسخ {0}", coupon.code))}>
            <Copy />
            {tr("نسخ الكود")}
          </DropdownMenuItem>
          {access.create && (
            <DropdownMenuItem onSelect={duplicate}>
              <Copy />
              {tr("نسخة منه")}
            </DropdownMenuItem>
          )}
          {(used ? access.edit && coupon.isActive : access.delete) && <DropdownMenuSeparator />}
          {used ? (
            access.edit &&
            coupon.isActive && (
              <DropdownMenuItem onSelect={() => setConfirm(true)}>
                <Pause />
                {tr("إيقاف")}
              </DropdownMenuItem>
            )
          ) : (
            access.delete && (
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
                <Trash2 />
                {tr("حذف")}
              </DropdownMenuItem>
            )
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirm} onOpenChange={(open) => !pending && setConfirm(open)}>
        <AlertDialogContent dir={tdir()} className="max-w-[20rem] gap-0 p-0 text-center">
          <AlertDialogHeader className="items-center gap-1 px-5 pt-6 pb-5 text-center sm:text-center">
            <AlertDialogTitle className="text-[17px] font-semibold">{used ? tr("توقف {0}؟", coupon.code) : tr("تمسح {0}؟", coupon.code)}</AlertDialogTitle>
            <AlertDialogDescription className="text-[13px] leading-[18px]">
              {used
                ? tr("الكود اتستخدم في طلبات، فهنحتفظ بيه عشان التقارير — بس محدش هيقدر يستخدمه تاني لحد ما تشغّله.")
                : tr("الكود هيتمسح نهائي، ولو حد حاططه في السلة هيتشال.")}
              {coupon.popupNames.length > 0 && tr(" النافذة المنبثقة \"{0}\" بتستخدمه وهتقف عن الظهور.", coupon.popupNames.join(tr("، ")))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-0 border-t border-border/60 sm:space-x-0">
            <AlertDialogCancel
              disabled={pending}
              className="m-0 h-11 rounded-none border-0 bg-transparent text-[17px] text-primary shadow-none hover:bg-(--fill-3)/60"
            >
              {tr("رجوع")}
            </AlertDialogCancel>
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="inline-flex h-11 items-center justify-center gap-1.5 border-s border-border/60 text-[17px] font-semibold text-(--sys-red) hover:bg-(--fill-3)/60 disabled:opacity-50"
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {used ? tr("إيقاف") : tr("حذف نهائي")}
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
