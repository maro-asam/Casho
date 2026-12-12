"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Copy, Eye, EyeOff, Loader2, Wand2 } from "lucide-react";

import { CreateStaffAccountAction, InviteTeamMemberAction } from "@/actions/team/team.actions";
import { SegmentedButtons, appleButton } from "@/components/saas-page";
import { type MemberPermission } from "@/lib/store/permissions";
import { cn } from "@/lib/utils";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";
import { AccessEditor, presetFor, toAccessInput, type AccessValue, type BranchOption } from "../_components/access-editor";

type Mode = "account" | "invite";

const field = "h-11 w-full rounded-[12px] bg-(--fill-3) px-3.5 text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A readable password: 4 letters + 4 digits + 2 letters (no look-alike characters). */
function makePassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const pick = (set: string, n: number) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (v) => set[v % set.length]).join("");
  return `${pick(letters, 4)}${pick(digits, 4)}${pick(letters, 2)}`;
}

export function NewMemberForm({
  grantable,
  branches,
  allBranchesAllowed,
}: {
  grantable: MemberPermission[] | null;
  branches: BranchOption[];
  allBranchesAllowed: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<Mode>("account");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [access, setAccess] = useState<AccessValue>(() => ({
    role: "STORE_STAFF",
    permissions: presetFor("STORE_STAFF").filter((p) => grantable === null || grantable.includes(p)),
    allBranches: allBranchesAllowed && branches.length <= 1,
    branchIds: !allBranchesAllowed || branches.length > 1 ? branches.filter((b) => b.isDefault).map((b) => b.id).slice(0, 1) : [],
  }));

  const branchesOk = access.allBranches || access.branchIds.length > 0;
  const accessOk = access.permissions.length > 0 && branchesOk;
  const ready = mode === "account" ? name.trim().length >= 2 && email.includes("@") && password.length >= 8 && accessOk : email.includes("@") && accessOk;

  function submit() {
    startTransition(async () => {
      if (mode === "account") {
        const result = await CreateStaffAccountAction({ name, email, password, access: toAccessInput(access) });
        if (!result.ok) {
          toast.error(trv(result.message));
          // Someone with their own Casho account is invited, never taken over.
          if (result.code === "EMAIL_TAKEN") setMode("invite");
          return;
        }
        toast.success(trv(result.message));
        router.push(`/team/${result.memberId}`);
        return;
      }
      const result = await InviteTeamMemberAction({ email, access: toAccessInput(access) });
      if (!result.ok) return void toast.error(trv(result.message));
      setInviteUrl(result.invitationUrl);
      toast.success(trv(result.message));
    });
  }

  if (inviteUrl) {
    return (
      <section className="apple-card mx-auto max-w-xl overflow-hidden p-6 text-center" dir={tdir()}>
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-(--sys-green)/12 text-(--sys-green)">
          <Check className="size-7" strokeWidth={2.6} />
        </span>
        <h2 className="mt-4 text-[22px] font-bold">{tr("الدعوة جاهزة")}</h2>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {tr("ابعت اللينك ده لـ {0}. أول ما يقبل هيدخل المتجر بالصلاحيات اللي اخترتها. اللينك صالح ٧ أيام.", email)}
        </p>
        <div className="mt-5 flex items-center gap-2 rounded-[12px] bg-(--fill-3) p-1.5 ps-3.5">
          <span className="min-w-0 flex-1 truncate text-start text-[13px]" dir="ltr">
            {inviteUrl}
          </span>
          <button
            type="button"
            className={cn(appleButton.filled, "h-9 px-4")}
            onClick={() =>
              navigator.clipboard
                ?.writeText(inviteUrl)
                .then(() => toast.success(tr("اتنسخ اللينك")))
                .catch(() => toast.error(tr("مقدرناش ننسخ")))
            }
          >
            <Copy className="size-4" />
            {tr("نسخ")}
          </button>
        </div>
        <Link href="/team" className={cn(appleButton.plain, "mt-4")}>
          {tr("رجوع للفريق")}
        </Link>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3" dir={tdir()}>
      <div className="space-y-5 lg:col-span-2">
        <section className="apple-card overflow-hidden">
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[17px] leading-[22px] font-semibold">{tr("مين؟")}</h2>
              <SegmentedButtons
                label={tr("طريقة الإضافة")}
                value={mode}
                onChange={setMode}
                options={[
                  ["account", tr("حساب جديد")],
                  ["invite", tr("دعوة بالإيميل")],
                ]}
              />
            </div>
            <p className="text-[13px] leading-[18px] text-muted-foreground">
              {mode === "account"
                ? tr("إنت بتعمل الحساب وتحدد كلمة السر، وتقدر توقفه أو تغيّر كلمة السر بعدين. مناسب للكاشير والموظفين.")
                : tr("للي عنده حساب في كاشو بالفعل: بيقبل الدعوة من حسابه وبيفضل حسابه ملكه.")}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              {mode === "account" && (
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-[13px] text-muted-foreground">{tr("الاسم")}</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="off" placeholder={tr("مثلاً: أحمد محمود")} className={field} />
                </label>
              )}
              <label className={cn("space-y-1.5", mode === "invite" && "sm:col-span-2")}>
                <span className="text-[13px] text-muted-foreground">{tr("الإيميل")}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                  autoComplete="off"
                  dir="ltr"
                  placeholder="name@example.com"
                  className={field}
                />
              </label>
              {mode === "account" && (
                <label className="space-y-1.5">
                  <span className="text-[13px] text-muted-foreground">{tr("كلمة السر")}</span>
                  <span className="relative block">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      maxLength={100}
                      autoComplete="new-password"
                      dir="ltr"
                      className={cn(field, "pe-20")}
                    />
                    <span className="absolute end-1.5 top-1/2 flex -translate-y-1/2 gap-0.5">
                      <button
                        type="button"
                        aria-label={tr("اقترح كلمة سر")}
                        className="grid size-8 place-items-center rounded-full text-primary hover:bg-primary/8"
                        onClick={() => {
                          setPassword(makePassword());
                          setShowPassword(true);
                        }}
                      >
                        <Wand2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={showPassword ? tr("إخفاء كلمة السر") : tr("إظهار كلمة السر")}
                        className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                        onClick={() => setShowPassword((v) => !v)}
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </span>
                  </span>
                  <span className="block text-[12px] text-muted-foreground">{tr("٨ حروف على الأقل وفيها رقم. مش هتظهر تاني بعد الحفظ.")}</span>
                </label>
              )}
            </div>
          </div>
        </section>

        <AccessEditor value={access} onChange={setAccess} grantable={grantable} branches={branches} allBranchesAllowed={allBranchesAllowed} />
      </div>

      <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <section className="apple-card space-y-3 p-5">
          <h2 className="text-[17px] leading-[22px] font-semibold">{tr("قبل ما تحفظ")}</h2>
          <ul className="space-y-2 text-[13px] leading-[18px] text-muted-foreground">
            <li>{tr("كل حاجة بيعملها بتتسجل باسمه في سجل النشاط.")}</li>
            <li>{tr("الموافقة على التحويلات وفتح الفروع والفلوس بتفضل معاك إنت بس.")}</li>
            <li>{tr("تقدر تغيّر صلاحياته أو توقفه في أي وقت.")}</li>
          </ul>
          <button type="button" className={cn(appleButton.filled, "w-full")} disabled={pending || !ready} onClick={submit}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {mode === "account" ? tr("اعمل الحساب") : tr("اعمل لينك الدعوة")}
          </button>
          {!accessOk && (
            <p className="text-center text-[12px] text-(--sys-orange)">
              {access.permissions.length === 0 ? tr("اختار صلاحية واحدة على الأقل") : tr("اختار فرع واحد على الأقل")}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
