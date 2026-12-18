"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, HandCoins, Loader2 } from "lucide-react";

import { SaveCodDepositAction, type CodDepositSettings } from "@/actions/payment-methods/payment-methods.actions";
import { PAYMENT_METHODS, PAYMENT_METHODS_BY_KEY, type PaymentMethodKey } from "@/constants/welcome/payment-methods";
import { Card, SegmentedButtons, appleButton } from "@/components/saas-page";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DEPOSIT_NOTE_MAX_LENGTH, depositAmountFor, readCodDepositConfig, type CodDepositAudience, type CodDepositMode } from "@/lib/payments/cod-deposit";
import { cn } from "@/lib/utils";
import { lazyIntl, tr, trv } from "@/lib/i18n/dashboard";
import { MethodLogo } from "./shared";

const money = lazyIntl.number({ maximumFractionDigits: 2 });
const egp = (piasters: number) => tr("{0} ج.م", money.format(piasters / 100));

/** "" ↔ null for the optional amounts. */
const num = (v: string) => (v.trim() === "" ? null : Number(v));
const str = (v: number | null) => (v === null ? "" : String(v));

/** The sample orders the preview prices (EGP), with typical shipping. */
const SAMPLES = [
  { total: 300, shipping: 50 },
  { total: 800, shipping: 60 },
  { total: 2500, shipping: 75 },
];

/**
 * Deposit (عربون) on cash on delivery: the merchant picks how much (fixed,
 * percent of the order, or the shipping fee), from whom (everyone, only risky
 * numbers, only new customers), from which order total, and how shoppers may
 * pay it. Saved on its own, with a live preview on sample orders.
 */
export function DepositCard({
  initial,
  codOn,
  transferKeys,
  paymobAvailable,
  onNeedSetup,
}: {
  initial: CodDepositSettings;
  /** Cash on delivery is offered at checkout. */
  codOn: boolean;
  /** Manual methods that have transfer details. */
  transferKeys: PaymentMethodKey[];
  /** Paymob is connected and the store prices in EGP. */
  paymobAvailable: boolean;
  onNeedSetup: (key: PaymentMethodKey) => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<CodDepositMode>(initial.mode);
  const [lastMode, setLastMode] = useState<Exclude<CodDepositMode, "OFF">>(initial.mode === "OFF" ? "PERCENT" : initial.mode);
  const [fixed, setFixed] = useState(initial.mode === "FIXED" ? str(initial.value) : "100");
  const [percent, setPercent] = useState(initial.mode === "PERCENT" ? str(initial.value) : "20");
  const [min, setMin] = useState(str(initial.min));
  const [max, setMax] = useState(str(initial.max));
  const [minOrder, setMinOrder] = useState(str(initial.minOrder));
  const [audience, setAudience] = useState<CodDepositAudience>(initial.audience);
  const [methods, setMethods] = useState<string[]>(initial.methods);
  const [note, setNote] = useState(initial.note);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const on = mode !== "OFF";
  const ways: { key: string; label: string; logo: string }[] = [
    ...transferKeys.map((key) => ({ key, label: PAYMENT_METHODS_BY_KEY[key].label, logo: PAYMENT_METHODS_BY_KEY[key].logo })),
    ...(paymobAvailable ? [{ key: "paymob", label: tr("كارت أو محفظة (Paymob)"), logo: PAYMENT_METHODS_BY_KEY.paymob.logo }] : []),
  ];
  const noWay = ways.length === 0;
  // Empty = every way; the switches show that as all on.
  const allowed = (key: string) => methods.length === 0 || methods.includes(key);
  function toggleWay(key: string, value: boolean) {
    const current = methods.length === 0 ? ways.map((w) => w.key) : methods;
    const next = value ? [...new Set([...current, key])] : current.filter((k) => k !== key);
    if (next.length === 0) {
      toast.error(tr("لازم تسيب طريقة واحدة على الأقل للعربون"));
      return;
    }
    setMethods(next.length === ways.length ? [] : next);
  }

  const value = mode === "FIXED" ? Number(fixed) : mode === "PERCENT" ? Number(percent) : 0;
  const preview = useMemo(() => {
    const config = readCodDepositConfig({
      codDepositMode: mode,
      codDepositValue: mode === "FIXED" ? Math.round((Number(fixed) || 0) * 100) : Math.round(Number(percent) || 0),
      codDepositMin: num(min) === null ? null : Math.round(num(min)! * 100),
      codDepositMax: num(max) === null ? null : Math.round(num(max)! * 100),
      codDepositMinOrder: num(minOrder) === null ? null : Math.round(num(minOrder)! * 100),
      codDepositAudience: audience,
    });
    return SAMPLES.map((s) => {
      const order = { total: (s.total + s.shipping) * 100, shipping: s.shipping * 100 };
      const deposit = depositAmountFor(config, order);
      return { ...s, order: order.total, deposit, rest: order.total - deposit };
    });
  }, [mode, fixed, percent, min, max, minOrder, audience]);

  function save(nextMode = mode) {
    setErrors({});
    startTransition(async () => {
      const res = await SaveCodDepositAction({
        mode: nextMode,
        value: nextMode === "FIXED" ? Number(fixed) || 0 : nextMode === "PERCENT" ? Number(percent) || 0 : 0,
        min: num(min),
        max: num(max),
        minOrder: num(minOrder),
        audience,
        methods,
        note: note.trim(),
      }).catch(() => null);
      if (!res?.success) {
        if (res?.errors) setErrors(Object.fromEntries(Object.entries(res.errors).map(([k, v]) => [k, trv(v)])));
        if (nextMode !== mode || nextMode === "OFF") setMode(initial.mode);
        toast.error(res?.message ? trv(res.message) : tr("مقدرناش نحفظ. جرّب تاني."));
        return;
      }
      toast.success(trv(res.message));
      router.refresh();
    });
  }

  function switchOn(v: boolean) {
    if (v) {
      setMode(lastMode);
      if (noWay) return; // the form shows what's missing; nothing to save yet
      save(lastMode);
    } else {
      if (mode !== "OFF") setLastMode(mode);
      setMode("OFF");
      save("OFF");
    }
  }

  const disabled = !codOn;

  return (
    <Card
      title={tr("عربون الدفع عند الاستلام")}
      subtitle={tr("خلي العميل يدفع جزء من الطلب مقدم والباقي للمندوب — بيقلل الطلبات الوهمية واللي بتترفض عند الاستلام.")}
      icon={HandCoins}
    >
      <label className={cn("flex items-center gap-4 border-b-[0.5px] border-border px-5 pb-3", disabled ? "opacity-50" : "cursor-pointer")}>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">{tr("اطلب عربون")}</span>
          <span className="block text-[13px] text-muted-foreground">
            {disabled ? tr("فعّل الدفع عند الاستلام الأول") : on ? tr("العميل بيدفع العربون قبل ما يأكد الطلب") : tr("الدفع عند الاستلام بالكامل")}
          </span>
        </span>
        <Switch className="apple-switch" checked={on} disabled={disabled || pending} onCheckedChange={switchOn} aria-label={tr("اطلب عربون")} />
      </label>

      {on && (
        <div className="space-y-6 px-5 py-5">
          {noWay && (
            <div className="flex items-start gap-2.5 rounded-[12px] bg-(--sys-orange)/8 p-3 text-[13px] leading-5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-(--sys-orange)" />
              <span>
                {tr("العميل محتاج طريقة يدفع بيها العربون.")}{" "}
                <button type="button" className="font-semibold text-primary hover:underline" onClick={() => onNeedSetup("instapay")}>
                  {tr("اكتب بيانات InstaPay")}
                </button>
                {" · "}
                <button type="button" className="font-semibold text-primary hover:underline" onClick={() => onNeedSetup("vodafone_cash")}>
                  {tr("أو محفظة")}
                </button>
                {" · "}
                <button type="button" className="font-semibold text-primary hover:underline" onClick={() => onNeedSetup("paymob")}>
                  {tr("أو اربط Paymob")}
                </button>
              </span>
            </div>
          )}

          {/* How much */}
          <section className="space-y-3">
            <p className="text-[13px] font-semibold text-muted-foreground">{tr("قيمة العربون")}</p>
            <SegmentedButtons
              label={tr("قيمة العربون")}
              value={mode as Exclude<CodDepositMode, "OFF">}
              onChange={(m) => {
                setMode(m);
                setLastMode(m);
              }}
              options={[
                ["PERCENT", tr("نسبة من الطلب")],
                ["FIXED", tr("مبلغ ثابت")],
                ["SHIPPING", tr("مصاريف الشحن")],
              ]}
            />
            {mode === "PERCENT" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={tr("النسبة ٪")} error={errors.value}>
                  <Input inputMode="numeric" type="number" min={1} max={100} value={percent} onChange={(e) => setPercent(e.target.value)} dir="ltr" />
                </Field>
                <Field label={tr("على الأقل (ج.م)")} hint={tr("اختياري")} error={errors.min}>
                  <Input inputMode="decimal" type="number" min={0} value={min} onChange={(e) => setMin(e.target.value)} dir="ltr" />
                </Field>
                <Field label={tr("بحد أقصى (ج.م)")} hint={tr("اختياري")} error={errors.max}>
                  <Input inputMode="decimal" type="number" min={0} value={max} onChange={(e) => setMax(e.target.value)} dir="ltr" />
                </Field>
              </div>
            )}
            {mode === "FIXED" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={tr("المبلغ (ج.م)")} error={errors.value}>
                  <Input inputMode="decimal" type="number" min={1} value={fixed} onChange={(e) => setFixed(e.target.value)} dir="ltr" />
                </Field>
              </div>
            )}
            {mode === "SHIPPING" && (
              <p className="text-[13px] leading-5 text-muted-foreground">
                {tr("العميل بيدفع مصاريف الشحن مقدم وتمن المنتجات عند الاستلام. الطلبات اللي شحنها مجاني مش بيتطلب عليها عربون.")}
              </p>
            )}
          </section>

          {/* From whom */}
          <section className="space-y-3">
            <p className="text-[13px] font-semibold text-muted-foreground">{tr("مين يدفع عربون؟")}</p>
            <div role="radiogroup" aria-label={tr("مين يدفع عربون؟")} className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  ["ALL", tr("كل الطلبات"), tr("أي طلب دفع عند الاستلام")],
                  ["RISKY", tr("الأرقام المشكوك فيها بس"), tr("أرقام رفضت استلام أو اتلغالها طلبات قبل كده")],
                  ["NEW_CUSTOMERS", tr("العملاء الجداد بس"), tr("اللي ماستلموش منك طلب قبل كده")],
                ] as const
              ).map(([key, label, hint]) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={audience === key}
                  onClick={() => setAudience(key)}
                  className={cn(
                    "rounded-[14px] border-[0.5px] p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    audience === key ? "border-primary bg-primary/6 ring-1 ring-primary/30" : "border-border bg-(--fill-3)/40 hover:bg-(--fill-3)",
                  )}
                >
                  <span className="block text-[15px] font-medium">{label}</span>
                  <span className="mt-0.5 block text-[12px] leading-4 text-muted-foreground">{hint}</span>
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label={tr("للطلبات من (ج.م)")} hint={tr("اختياري — سيبه فاضي لكل الطلبات")} error={errors.minOrder}>
                <Input inputMode="decimal" type="number" min={0} value={minOrder} onChange={(e) => setMinOrder(e.target.value)} dir="ltr" />
              </Field>
            </div>
          </section>

          {/* How it's paid */}
          {ways.length > 0 && (
            <section className="space-y-2">
              <p className="text-[13px] font-semibold text-muted-foreground">{tr("العميل يدفع العربون بـ")}</p>
              <ul className="apple-rows overflow-hidden rounded-[14px] bg-(--fill-3)/40 [--row-inset:60px]">
                {ways.map((w) => (
                  <li key={w.key}>
                    <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5">
                      <MethodLogo src={w.logo} alt="" size="sm" />
                      <span className="min-w-0 flex-1 text-[15px]">{w.label}</span>
                      <Switch className="apple-switch" checked={allowed(w.key)} onCheckedChange={(v) => toggleWay(w.key, v)} aria-label={w.label} />
                    </label>
                  </li>
                ))}
              </ul>
              <p className="text-[12px] leading-4 text-muted-foreground">
                {tr("التحويل بيطلب نفس إثبات التحويل اللي محدده تحت، وPaymob بيأكد العربون لوحده. طرق التحويل اللي عليها بيانات بس هي اللي بتظهر هنا.")}
              </p>
            </section>
          )}

          <section className="space-y-2">
            <p className="text-[13px] font-semibold text-muted-foreground">
              {tr("رسالة للعميل")} <span className="font-normal">{tr("(اختياري)")}</span>
            </p>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={DEPOSIT_NOTE_MAX_LENGTH}
              placeholder={tr("مثال: العربون بيتخصم من إجمالي الطلب، ومش بيترد لو الطلب اترفض عند الاستلام.")}
              className="resize-y text-[15px] leading-6"
            />
            {errors.note && <p className="text-[13px] text-(--sys-red)">{errors.note}</p>}
          </section>

          {/* Preview on sample orders */}
          <section className="space-y-2">
            <p className="text-[13px] font-semibold text-muted-foreground">{tr("كده هيبقى على طلبات زي دي")}</p>
            <div className="overflow-hidden rounded-[14px] border-[0.5px] border-border">
              <table className="w-full text-[13px] tabular-nums">
                <thead className="bg-(--fill-3)/50 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-start font-medium">{tr("الطلب (شامل الشحن)")}</th>
                    <th className="px-3 py-2 text-start font-medium">{tr("العربون")}</th>
                    <th className="px-3 py-2 text-start font-medium">{tr("عند الاستلام")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {preview.map((row) => (
                    <tr key={row.total}>
                      <td className="px-3 py-2">{egp(row.order)}</td>
                      <td className={cn("px-3 py-2 font-semibold", row.deposit > 0 ? "text-primary" : "text-muted-foreground")}>
                        {row.deposit > 0 ? egp(row.deposit) : tr("مفيش")}
                      </td>
                      <td className="px-3 py-2">{egp(row.rest)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {audience !== "ALL" && (
              <p className="text-[12px] leading-4 text-muted-foreground">
                {audience === "RISKY" ? tr("ده للأرقام المشكوك فيها بس — الباقي بيدفع عند الاستلام كامل.") : tr("ده للعملاء الجداد بس — اللي استلم منك قبل كده بيدفع عند الاستلام كامل.")}
              </p>
            )}
          </section>

          <button
            type="button"
            onClick={() => save()}
            disabled={pending || noWay || (mode !== "SHIPPING" && !(value > 0))}
            className={cn(appleButton.filled, "h-11 w-full sm:w-auto sm:px-8")}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {tr("احفظ العربون")}
          </button>
        </div>
      )}
    </Card>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-[13px] font-medium">
        {label}
        {hint && <span className="ms-1 font-normal text-muted-foreground">{hint}</span>}
      </span>
      {children}
      {error && <span className="block text-[12px] text-(--sys-red)">{error}</span>}
    </label>
  );
}

/** Manual methods (any region) the merchant typed transfer details for. */
export function transferKeysFrom(details: Record<string, string>): PaymentMethodKey[] {
  return PAYMENT_METHODS.filter((m) => m.manual && !m.retired && details[m.key]?.trim()).map((m) => m.key);
}
