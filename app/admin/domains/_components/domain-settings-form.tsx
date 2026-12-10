"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updateDomainSettingsAction } from "@/actions/admin/domains.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { sellPrice } from "@/lib/domains/pricing";
import type { Registrant } from "@/lib/domains/registrant";
import { lazyIntl, tr, trv } from "@/lib/i18n/dashboard";

type Initial = {
  enabled: boolean;
  /** Piasters per USD. */
  usdRate: number;
  markupBps: number;
  registrant: Registrant | null;
};

const CONTACT_FIELDS: { key: keyof Registrant; label: string; placeholder?: string; ltr?: boolean; optional?: boolean }[] = [
  { key: "firstName", get label() { return tr("الاسم الأول"); }, placeholder: "Mohamed", ltr: true },
  { key: "lastName", get label() { return tr("اسم العائلة"); }, placeholder: "Ali", ltr: true },
  { key: "companyName", get label() { return tr("اسم الشركة"); }, placeholder: "Casho", ltr: true, optional: true },
  { key: "email", get label() { return tr("البريد"); }, placeholder: "domains@casho.store", ltr: true },
  { key: "phone", get label() { return tr("الموبايل (دولي)"); }, placeholder: "+201001234567", ltr: true },
  { key: "address1", get label() { return tr("العنوان"); }, placeholder: "12 Street, District", ltr: true },
  { key: "city", get label() { return tr("المدينة"); }, placeholder: "Cairo", ltr: true },
  { key: "state", get label() { return tr("المحافظة"); }, placeholder: "Cairo", ltr: true },
  { key: "zip", get label() { return tr("الرمز البريدي"); }, placeholder: "11511", ltr: true },
  { key: "country", get label() { return tr("الدولة (كود)"); }, placeholder: "EG", ltr: true },
];

const egp = lazyIntl.number({ style: "currency", currency: "EGP", maximumFractionDigits: 0 });

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs text-destructive">
      {trv(message)}
    </p>
  );
}

export function DomainSettingsForm({ initial, registrarReady }: { initial: Initial; registrarReady: boolean }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [rate, setRate] = useState(String(initial.usdRate / 100));
  const [markup, setMarkup] = useState(String(initial.markupBps / 100));
  const [contact, setContact] = useState<Record<string, string>>(() => {
    const c = initial.registrant ?? {};
    return Object.fromEntries(CONTACT_FIELDS.map((f) => [f.key, String((c as Record<string, unknown>)[f.key] ?? (f.key === "country" ? "EG" : ""))]));
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const rateNum = Number(rate);
  const markupNum = Number(markup);
  const sample =
    Number.isFinite(rateNum) && rateNum > 0 && Number.isFinite(markupNum) && markupNum >= 0
      ? sellPrice(12.03, { usdRate: Math.round(rateNum * 100), markupBps: Math.round(markupNum * 100) })
      : null;

  function save() {
    start(async () => {
      try {
        const res = await updateDomainSettingsAction({
          enabled,
          usdRate: Number(rate),
          markupPercent: Number(markup),
          registrant: { ...contact, companyName: contact.companyName || undefined },
        });
        setErrors(res.fieldErrors ?? {});
        if (!res.success) {
          toast.error(trv(res.message));
          return;
        }
        toast.success(trv(res.message));
        router.refresh();
      } catch (error) {
        toast.error(trv(error instanceof Error && error.message !== "Unauthorized" ? error.message : tr("حصل خطأ، جرّب تاني")));
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="apple-card apple-rows overflow-hidden [--row-inset:20px]">
        <label className="flex cursor-pointer items-start justify-between gap-6 px-5 py-4">
          <span>
            <span className="block text-[15px] font-medium">{tr("التجار يقدروا يشتروا دومينات")}</span>
            <span className="mt-1 block text-[13px] leading-[18px] text-muted-foreground">
              {tr("بيظهر «اشتري دومين» في صفحة الدومين. التجديد للدومينات اللي اتباعت بيكمّل حتى لو قفلته.")}
              {!registrarReady && tr(" — VERCEL_API_TOKEN مش متظبط على السيرفر، فالبيع مش هيظهر لحد ما يتظبط.")}
            </span>
          </span>
          <Switch aria-label={tr("التجار يقدروا يشتروا دومينات")} checked={enabled} onCheckedChange={setEnabled} />
        </label>

        <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="usdRate">{tr("سعر الدولار (جنيه)")}</Label>
            <Input id="usdRate" inputMode="decimal" dir="ltr" value={rate} onChange={(e) => setRate(e.target.value)} />
            <FieldError message={errors.usdRate} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="markup">{tr("الهامش فوق سعر Vercel (%)")}</Label>
            <Input id="markup" inputMode="decimal" dir="ltr" value={markup} onChange={(e) => setMarkup(e.target.value)} />
            <FieldError message={errors.markupPercent} />
          </div>
          <p className="text-[13px] leading-[18px] text-muted-foreground sm:col-span-2">
            {tr("الهامش بيغطي عمولة البنك على الدفع بالدولار وأي حركة في السعر. السعر بيتقرّب لأقرب ٥ جنيه لفوق.")}
            {sample !== null && (
              <>
                {" "}
                {tr("مثال:")} <span dir="ltr">.com</span> {tr("بـ 12.03$ هيتباع بـ")} <span className="font-semibold text-foreground">{egp.format(sample / 100)}</span>.
              </>
            )}
          </p>
        </div>
      </section>

      <section className="apple-card space-y-4 p-5">
        <div className="space-y-0.5">
          <h2 className="text-[17px] font-semibold">{tr("بيانات المسجّل")}</h2>
          <p className="text-[13px] leading-[18px] text-muted-foreground">
            {tr("بتتبعت للـ registry مع كل دومين (بيانات كاشو، مش التاجر). بالإنجليزي، ولازم تكون حقيقية — الـ registry ممكن يبعت إيميل تأكيد.")}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {CONTACT_FIELDS.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`registrant-${f.key}`}>
                {f.label}
                {f.optional && <span className="font-normal text-muted-foreground"> {tr("(اختياري)")}</span>}
              </Label>
              <Input
                id={`registrant-${f.key}`}
                dir={f.ltr ? "ltr" : undefined}
                placeholder={f.placeholder}
                value={contact[f.key] ?? ""}
                onChange={(e) => setContact((c) => ({ ...c, [f.key]: e.target.value }))}
              />
              <FieldError message={errors[`registrant.${f.key}`]} />
            </div>
          ))}
        </div>
      </section>

      <Button onClick={save} disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {tr("احفظ الإعدادات")}
      </Button>
    </div>
  );
}
