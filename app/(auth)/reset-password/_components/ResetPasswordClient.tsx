"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";

import { ResetPasswordAction } from "@/actions/auth/forgot-password.actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AuthSplit } from "@/app/(auth)/_components/auth-split";
import { LoginAside } from "@/app/(auth)/_components/login-aside";
import { PasswordInput } from "@/app/(auth)/_components/auth-controls";
import { PRIMARY_BUTTON_CLASS } from "@/app/(auth)/_components/forms/form-field";

const initialState = null;

export default function ResetPasswordClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";

  const [state, formAction, isPending] = useActionState(
    ResetPasswordAction,
    initialState,
  );

  useEffect(() => {
    if (state?.success) {
      const timer = setTimeout(() => {
        router.push("/login");
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [state, router]);

  return (
    <AuthSplit aside={<LoginAside />} switchLabel="تسجيل الدخول" switchHref="/login">
      
          <div className="mb-8 text-center">
            <h1 className="text-[28px] leading-[34px] font-bold">تغيير كلمة المرور</h1>
            <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
              اكتب كلمة المرور الجديدة لحسابك.
            </p>
          </div>

          {!token ? (
            <div className="space-y-4 rounded-[12px] bg-(--sys-red)/10 p-4 text-[15px] text-(--sys-red)">
              <p>الرابط غير صالح.</p>
              <Link
                href="/forgot-password"
                className="inline-block font-medium underline underline-offset-4"
              >
                ارجع لصفحة استرجاع كلمة المرور
              </Link>
            </div>
          ) : (
            <form action={formAction} className="space-y-4">
              <input type="hidden" name="token" value={token} />

              <div className="space-y-2">
                <Label htmlFor="password">كلمة المرور الجديدة</Label>
                <PasswordInput
                  id="password"
                  name="password"
                  placeholder="••••••••"
                  required
                />
                <p className="text-[13px] text-muted-foreground">
                  8 أحرف على الأقل، وتحتوي على رقم واحد على الأقل
                </p>
                {state?.fieldErrors?.password ? (
                  <p className="text-[15px] text-(--sys-red)">
                    {state.fieldErrors.password}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">تأكيد كلمة المرور</Label>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder="••••••••"
                  required
                />
                {state?.fieldErrors?.confirmPassword ? (
                  <p className="text-[15px] text-(--sys-red)">
                    {state.fieldErrors.confirmPassword}
                  </p>
                ) : null}
              </div>

              {state?.error ? (
                <div className="rounded-[12px] bg-(--sys-red)/10 px-3 py-2 text-[15px] text-(--sys-red)">
                  {state.error}
                </div>
              ) : null}

              {state?.success ? (
                <div className="rounded-[12px] bg-primary/8 px-3 py-2 text-[15px] text-foreground">
                  {state.message}
                </div>
              ) : null}

              <Button
                type="submit"
                className={`${PRIMARY_BUTTON_CLASS} w-full`}
                disabled={isPending}
              >
                {isPending ? "جاري الحفظ..." : "حفظ كلمة المرور الجديدة"}
              </Button>
            </form>
          )}
        </AuthSplit>
  );
}
