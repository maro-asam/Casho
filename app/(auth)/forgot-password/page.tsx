"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ForgotPasswordAction } from "@/actions/auth/forgot-password.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthSplit } from "@/app/(auth)/_components/auth-split";
import { LoginAside } from "@/app/(auth)/_components/login-aside";
import { FIELD_CLASS, PRIMARY_BUTTON_CLASS } from "@/app/(auth)/_components/forms/form-field";

const initialState = null;

export default function ForgotPasswordRoute() {
  const [state, formAction, isPending] = useActionState(
    ForgotPasswordAction,
    initialState,
  );

  return (
    <AuthSplit aside={<LoginAside />} switchPrompt="معندكش حساب؟" switchLabel="اعمل متجرك" switchHref="/register">
      
          <div className="mb-8 text-center">
            <h1 className="text-[28px] leading-[34px] font-bold">نسيت كلمة المرور؟</h1>
            <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
              اكتب البريد الإلكتروني المرتبط بحسابك، وهنبعت لك رابط تغيير الباسورد.
            </p>
          </div>

          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input
                id="email"
                name="email"
                type="email"
                dir="ltr"
                placeholder="you@example.com"
                required
                className={FIELD_CLASS}
              />
              {state?.fieldErrors?.email ? (
                <p className="text-[15px] text-(--sys-red)">
                  {state.fieldErrors.email}
                </p>
              ) : null}
            </div>

            {state?.error ? (
              <div className="rounded-[12px] bg-(--sys-red)/10 px-3 py-2 text-[15px] text-(--sys-red)">
                {state.error}
              </div>
            ) : null}

            {state?.success ? (
              <div className="rounded-[12px] bg-primary/8 px-3 py-3 text-[15px]">
                <p className="text-foreground">{state.message}</p>
              </div>
            ) : null}

            <Button
              type="submit"
              className={`${PRIMARY_BUTTON_CLASS} w-full`}
              disabled={isPending}
            >
              {isPending ? "جاري الإرسال..." : "إرسال رابط الاسترجاع"}
            </Button>
          </form>

          <div className="mt-6 text-center text-[15px] text-muted-foreground">
            تذكرت كلمة المرور؟{" "}
            <Link
              href="/login"
              className="font-medium text-primary underline underline-offset-4"
            >
              ارجع لتسجيل الدخول
            </Link>
          </div>
        </AuthSplit>
  );
}