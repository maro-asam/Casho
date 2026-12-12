"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Crown, KeyRound, Loader2, PauseCircle, PlayCircle, UserMinus } from "lucide-react";

import {
  RemoveMemberAction,
  ResetMemberPasswordAction,
  SetMemberActiveAction,
  TransferOwnershipAction,
} from "@/actions/team/team.actions";
import { appleButton } from "@/components/saas-page";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";

type Open = "deactivate" | "password" | "remove" | "owner" | null;

export function MemberActions({
  memberId,
  name,
  isActive,
  managed,
  can,
}: {
  memberId: string;
  name: string;
  isActive: boolean;
  managed: boolean;
  can: { deactivate: boolean; resetPassword: boolean; transferOwnership: boolean };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState<Open>(null);
  const [password, setPassword] = useState("");

  function run(task: () => Promise<{ ok: boolean; message: string }>, after?: () => void) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) return void toast.error(trv(result.message));
      toast.success(trv(result.message));
      setOpen(null);
      setPassword("");
      if (after) after();
      else router.refresh();
    });
  }

  if (!can.deactivate && !can.resetPassword && !can.transferOwnership) return null;

  const row = "flex min-h-11 w-full items-center gap-3 px-5 py-2.5 text-start text-[15px] transition-colors hover:bg-muted/50 disabled:opacity-50";

  return (
    <section className="apple-card overflow-hidden" dir={tdir()}>
      <ul className="apple-rows [--row-inset:52px]">
        {can.deactivate &&
          (isActive ? (
            <li>
              <button type="button" className={row} onClick={() => setOpen("deactivate")} disabled={pending}>
                <PauseCircle className="size-5 text-(--sys-orange)" strokeWidth={1.8} />
                {tr("إيقاف الحساب")}
              </button>
            </li>
          ) : (
            <li>
              <button type="button" className={row} onClick={() => run(() => SetMemberActiveAction(memberId, true))} disabled={pending}>
                <PlayCircle className="size-5 text-(--sys-green)" strokeWidth={1.8} />
                {tr("تشغيل الحساب تاني")}
              </button>
            </li>
          ))}
        {can.resetPassword && (
          <li>
            <button type="button" className={row} onClick={() => setOpen("password")} disabled={pending}>
              <KeyRound className="size-5 text-primary" strokeWidth={1.8} />
              {tr("كلمة سر جديدة")}
            </button>
          </li>
        )}
        {can.transferOwnership && (
          <li>
            <button type="button" className={row} onClick={() => setOpen("owner")} disabled={pending}>
              <Crown className="size-5 text-(--sys-indigo)" strokeWidth={1.8} />
              {tr("نقل ملكية المتجر")}
            </button>
          </li>
        )}
        {can.deactivate && (
          <li>
            <button type="button" className={cn(row, "text-(--sys-red)")} onClick={() => setOpen("remove")} disabled={pending}>
              <UserMinus className="size-5" strokeWidth={1.8} />
              {tr("شيله من الفريق")}
            </button>
          </li>
        )}
      </ul>

      <Dialog open={open === "deactivate"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("توقف حساب {0}؟", name)}</DialogTitle>
            <DialogDescription>
              {managed
                ? tr("هيخرج من كل الأجهزة ومش هيقدر يدخل لحد ما تشغّله تاني. صلاحياته وسجله بيفضلوا زي ما هما.")
                : tr("مش هيقدر يفتح المتجر ده لحد ما تشغّله تاني. حسابه الشخصي في كاشو بيفضل شغال.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button type="button" className={appleButton.destructiveFilled} disabled={pending} onClick={() => run(() => SetMemberActiveAction(memberId, false))}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("إيقاف")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "password"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("كلمة سر جديدة لـ {0}", name)}</DialogTitle>
            <DialogDescription>{tr("هيخرج من كل الأجهزة ويدخل بكلمة السر الجديدة. ابعتهاله بنفسك — مش هتظهر تاني.")}</DialogDescription>
          </DialogHeader>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={100}
            autoComplete="new-password"
            dir="ltr"
            placeholder={tr("٨ حروف على الأقل وفيها رقم")}
            className="h-11 w-full rounded-[12px] bg-(--fill-3) px-3.5 text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button
              type="button"
              className={cn(appleButton.filled, "h-9 px-4")}
              disabled={pending || password.length < 8}
              onClick={() => run(() => ResetMemberPasswordAction(memberId, password))}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("حفظ كلمة السر")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "remove"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("تشيل {0} من الفريق؟", name)}</DialogTitle>
            <DialogDescription>
              {tr("مبيعاته وورديّاته وسجل نشاطه بيفضلوا باسمه. لو حبيت يرجع هتضيفه من جديد. لو عايز توقفه مؤقتًا استخدم «إيقاف الحساب».")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button
              type="button"
              className={appleButton.destructiveFilled}
              disabled={pending}
              onClick={() => run(() => RemoveMemberAction(memberId), () => router.push("/team"))}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("شيله")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "owner"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir={tdir()} className="rounded-[22px] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr("تنقل ملكية المتجر لـ {0}؟", name)}</DialogTitle>
            <DialogDescription>
              {tr("هيبقى هو صاحب المتجر: الرصيد والاشتراك والفروع والفريق. إنت هتفضل مدير فرع في كل الفروع، ومش هتقدر ترجع الملكية غير لو هو نقلهالك.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <button type="button" className={appleButton.tinted} onClick={() => setOpen(null)} disabled={pending}>
              {tr("رجوع")}
            </button>
            <button
              type="button"
              className={appleButton.destructiveFilled}
              disabled={pending}
              onClick={() => run(() => TransferOwnershipAction(memberId), () => router.push("/dashboard"))}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {tr("انقل الملكية")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
