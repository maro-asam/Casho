"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { RegisterGoogleAction } from "@/actions/auth/register-google.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isNeedAnswered, type CurrentPlatform, type SignupNeed } from "@/lib/onboarding/signup-need";
import { cn } from "@/lib/utils";
import { NeedPicker } from "../need-picker";
import { ReferralCodeField } from "../referral-code-field";
import { FIELD_CLASS, FormField, PRIMARY_BUTTON_CLASS } from "./form-field";

const PHONE_RE = /^(010|011|012|015)\d{8}$/;

const COUNTRIES = [
  "مصر",
  "السعودية",
  "الإمارات",
  "الكويت",
  "قطر",
  "البحرين",
  "عُمان",
  "الأردن",
  "المغرب",
  "تونس",
  "الجزائر",
  "ليبيا",
  "السودان",
  "العراق",
  "لبنان",
  "سوريا",
  "فلسطين",
  "اليمن",
  "أخرى",
];

const BUSINESS_TYPES = [
  "ملابس وأزياء",
  "إلكترونيات وتقنية",
  "أغذية ومشروبات",
  "صحة وجمال",
  "صيدلية",
  "منزل وديكور",
  "رياضة ولياقة",
  "كتب وتعليم",
  "مجوهرات وإكسسوارات",
  "حرف يدوية",
  "خدمات رقمية",
  "أطفال وألعاب",
  "سيارات وقطع غيار",
  "أخرى",
];

type Props = {
  email: string;
  name: string;
  /** A referral code the page already verified (carried across the Google round trip). */
  refCode?: string;
};

export function CompleteGoogleForm({ email, name, refCode }: Props) {
  const [referralCode, setReferralCode] = useState(refCode ?? "");
  const [state, formAction, isPending] = useActionState(
    RegisterGoogleAction,
    null,
  );
  // Controlled: React clears uncontrolled fields after every action, errors included.
  const [storeName, setStoreName] = useState("");
  const [country, setCountry] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [need, setNeed] = useState<SignupNeed | null>(null);
  const [platform, setPlatform] = useState<CurrentPlatform | null>(null);
  // Google gives no phone — asked here, required like the email signup.
  const [phone, setPhone] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneOk = PHONE_RE.test(phone.trim());
  const phoneError =
    state?.fieldErrors?.phoneNumber ??
    (phoneTouched && !phoneOk ? (phone ? "رقم مصري من ١١ رقم يبدأ بـ 010 أو 011 أو 012 أو 015" : "رقم الموبايل مطلوب") : undefined);

  useEffect(() => {
    if (state?.error) toast.error(state.error);
    if (state?.success) {
      toast.success(state.message ?? "تم إنشاء الحساب بنجاح 🎉");
      // Full page load: the action just set the session cookie (see login-form).
      // The dashboard sends a store that hasn't been set up on to onboarding.
      window.location.replace("/dashboard");
    }
  }, [state]);
  const busy = isPending || !!state?.success;

  return (
    <form action={formAction} className="space-y-5">
      {/* Read-only Google info */}
      <div className="rounded-[14px] bg-card px-4 py-3 text-[15px]">
        <p className="text-muted-foreground">سجّلت بواسطة Google</p>
        <p className="mt-0.5 font-medium text-foreground">{name || email}</p>
        <p className="text-[13px] text-muted-foreground">{email}</p>
      </div>

      <FormField
        htmlFor="storeName"
        label="اسم المتجر"
        error={state?.fieldErrors?.storeName}
      >
        <Input
          id="storeName"
          name="storeName"
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          maxLength={60}
          placeholder="مثال: Maro Store"
          className={FIELD_CLASS}
          required
        />
      </FormField>

      <FormField htmlFor="phoneNumber" label="رقم الموبايل" error={phoneError} hint="هنكلمك عليه لو احتجت مساعدة في متجرك.">
        <Input
          id="phoneNumber"
          name="phoneNumber"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 11))}
          onBlur={() => setPhoneTouched(true)}
          placeholder="01xxxxxxxxx"
          dir="ltr"
          autoComplete="tel"
          inputMode="numeric"
          required
          aria-invalid={!!phoneError}
          className={cn(FIELD_CLASS, "tabular-nums")}
        />
      </FormField>

      <FormField
        htmlFor="country"
        label="البلد"
        error={state?.fieldErrors?.country}
      >
        <Select
          name="country"
          value={country}
          onValueChange={setCountry}
          required
        >
          <SelectTrigger className={cn(FIELD_CLASS, "w-full data-[size=default]:h-12")}>
            <SelectValue placeholder="اختر البلد" />
          </SelectTrigger>
          <SelectContent>
            {COUNTRIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="country" value={country} />
      </FormField>

      <FormField
        htmlFor="businessType"
        label="نوع النشاط"
        error={state?.fieldErrors?.businessType}
      >
        <Select
          name="businessType"
          value={businessType}
          onValueChange={setBusinessType}
          required
        >
          <SelectTrigger className={cn(FIELD_CLASS, "w-full data-[size=default]:h-12")}>
            <SelectValue placeholder="اختر نوع نشاطك" />
          </SelectTrigger>
          <SelectContent>
            {BUSINESS_TYPES.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="businessType" value={businessType} />
      </FormField>

      <div className="space-y-2">
        <p className="px-1 text-[13px] font-semibold text-muted-foreground">إنت فين دلوقتي؟</p>
        <NeedPicker need={need} platform={platform} onNeed={setNeed} onPlatform={setPlatform} errors={state?.fieldErrors} />
        <input type="hidden" name="signupNeed" value={need ?? ""} />
        <input type="hidden" name="currentPlatform" value={platform ?? ""} />
      </div>

      <ReferralCodeField
        name="refCode"
        value={referralCode}
        onChange={setReferralCode}
        knownCode={refCode}
        error={state?.fieldErrors?.refCode}
      />

      <Button
        type="submit"
        disabled={busy || !country || !businessType || !isNeedAnswered(need, platform) || !phoneOk}
        className={cn(PRIMARY_BUTTON_CLASS, "w-full")}
      >
        {busy ? (
          <>
            <Loader2 className="me-2 size-4 animate-spin" />
            جاري الإنشاء...
          </>
        ) : (
          "ابدأ متجرك"
        )}
      </Button>
    </form>
  );
}
