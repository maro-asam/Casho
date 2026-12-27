"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Layers, Loader2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";

import {
  adminAdjustStoreBalanceAction,
  adminAssignStorePlanAction,
  adminExtendStoreSubscriptionAction,
  adminTopUpStoreBalanceAction,
} from "@/actions/admin/admin-store.actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtMoney } from "../../../_lib/format";
import { tr, tdir, trv, bilingual } from "@/lib/i18n/dashboard";

type Result = { success: boolean; message: string };

/** Shared submit plumbing: pending state, toast, refresh, optional reset. */
function useSubmit() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const submit = (fn: () => Promise<Result>, onSuccess?: () => void) =>
    start(async () => {
      try {
        const result = await fn();
        if (result.success) {
          toast.success(trv(result.message));
          onSuccess?.();
          router.refresh();
        } else toast.error(trv(result.message));
      } catch {
        toast.error(tr("حصل خطأ، جرّب تاني"));
      }
    });
  return { pending, submit };
}

/** "150.5" EGP → 15050 piasters; NaN when not a positive amount with ≤2 decimals. */
function toPiasters(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return NaN;
  return Math.round(Number(value) * 100);
}

export function BalanceForm({ storeId, balance }: { storeId: string; balance: number }) {
  const [mode, setMode] = useState<"topup" | "add" | "deduct">("topup");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const { pending, submit } = useSubmit();

  const piasters = toPiasters(amount);
  const valid = Number.isFinite(piasters) && piasters > 0 && (mode !== "deduct" || piasters <= balance);
  const after = valid ? balance + (mode === "deduct" ? -piasters : piasters) : null;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    submit(
      () =>
        mode === "topup"
          ? adminTopUpStoreBalanceAction({ storeId, amount: piasters, note })
          : adminAdjustStoreBalanceAction({ storeId, amount: mode === "deduct" ? -piasters : piasters, note }),
      () => {
        setAmount("");
        setNote("");
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)} dir={tdir()}>
        <TabsList className="w-full">
          <TabsTrigger value="topup" className="flex-1 text-[13px]">
            {tr("شحن رصيد")}
          </TabsTrigger>
          <TabsTrigger value="add" className="flex-1 text-[13px]">
            {tr("إضافة تعويض")}
          </TabsTrigger>
          <TabsTrigger value="deduct" className="flex-1 text-[13px]">
            {bilingual({ ar: "خصم", en: "Deduct" })}
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <p className="text-[13px] leading-5 text-muted-foreground">
        {mode === "topup"
          ? tr("بيتسجّل كـ«شحن» وبيحاول يجدد الاشتراك لو منتهي. استخدمه للتحويلات اللي اتأكدت خارج النظام.")
          : mode === "add"
            ? tr("تعديل يدوي بالزيادة (تعويض، تصحيح خطأ). مش بيتحسب كإيراد شحن.")
            : tr("تعديل يدوي بالنقص. مينفعش الرصيد يبقى سالب.")}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="balance-amount">{tr("المبلغ (جنيه)")}</Label>
          <Input
            id="balance-amount"
            inputMode="decimal"
            dir="ltr"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={amount !== "" && !valid}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="balance-note">{tr("ملاحظة (بتظهر في سجل التاجر)")}</Label>
          <Input id="balance-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("مثال: تحويل إنستا باي رقم ...")} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">
          {amount !== "" && !valid
            ? mode === "deduct" && Number.isFinite(piasters) && piasters > balance
              ? tr("المبلغ أكبر من الرصيد الحالي.")
              : tr("اكتب مبلغ صحيح (رقم موجب، لحد قرشين عشريين).")
            : after !== null
              ? tr("الرصيد بعد العملية: {0}", fmtMoney(after))
              : tr("الرصيد الحالي: {0}", fmtMoney(balance))}
        </p>
        <Button type="submit" size="sm" disabled={!valid || pending} variant={mode === "deduct" ? "destructive" : "default"}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : mode === "deduct" ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
          {mode === "topup" ? tr("اشحن") : mode === "add" ? tr("أضف") : tr("اخصم")}
        </Button>
      </div>
    </form>
  );
}

function FormDialog({
  trigger,
  title,
  description,
  children,
  submitLabel,
  canSubmit,
  pending,
  onSubmit,
  open,
  onOpenChange,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
  submitLabel: string;
  canSubmit: boolean;
  pending: boolean;
  onSubmit: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent dir={tdir()} className="sm:max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) onSubmit();
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              {tr("رجوع")}
            </Button>
            <Button type="submit" disabled={!canSubmit || pending}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ExtendSubscriptionDialog({ storeId }: { storeId: string }) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState("30");
  const [note, setNote] = useState("");
  const { pending, submit } = useSubmit();
  const n = Number(days);
  const valid = Number.isInteger(n) && n >= 1 && n <= 366;

  return (
    <FormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="outline" size="sm">
          <CalendarPlus className="size-3.5" />
          {tr("مد مجاني")}
        </Button>
      }
      title={tr("مد الاشتراك مجانًا")}
      description={tr("الأيام بتتضاف على نهاية الفترة الحالية (أو من النهارده لو منتهية) والمتجر بيتفعل. مفيش خصم من الرصيد.")}
      submitLabel={tr("مد الاشتراك")}
      canSubmit={valid}
      pending={pending}
      onSubmit={() => submit(() => adminExtendStoreSubscriptionAction({ storeId, days: n, note }), () => setOpen(false))}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {[7, 14, 30, 90].map((d) => (
            <Button key={d} type="button" size="sm" variant={days === String(d) ? "default" : "outline"} onClick={() => setDays(String(d))}>
              {tr("{0} يوم", d)}
            </Button>
          ))}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="extend-days">{tr("عدد الأيام")}</Label>
          <Input id="extend-days" inputMode="numeric" dir="ltr" value={days} onChange={(e) => setDays(e.target.value)} aria-invalid={!valid} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="extend-note">{tr("السبب (للسجل الداخلي)")}</Label>
          <Input id="extend-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("تعويض عن عطل، عرض خاص…")} />
        </div>
      </div>
    </FormDialog>
  );
}

export function AssignPlanDialog({
  storeId,
  plans,
  currentPlanId,
  currentCycle,
}: {
  storeId: string;
  plans: { id: string; name: string; monthlyPrice: number; yearlyPrice: number; isActive: boolean }[];
  currentPlanId: string | null;
  currentCycle: "MONTHLY" | "YEARLY";
}) {
  const [open, setOpen] = useState(false);
  const [planId, setPlanId] = useState(currentPlanId ?? plans[0]?.id ?? "");
  const [cycle, setCycle] = useState<"MONTHLY" | "YEARLY">(currentCycle);
  const { pending, submit } = useSubmit();
  const plan = plans.find((p) => p.id === planId);
  const unchanged = planId === currentPlanId && cycle === currentCycle;

  return (
    <FormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="outline" size="sm">
          <Layers className="size-3.5" />
          {tr("تغيير الباقة")}
        </Button>
      }
      title={tr("تغيير باقة المتجر")}
      description={tr("التغيير بيسري فورًا على المميزات، والسعر الجديد بيتخصم من التجديد الجاي. مفيش خصم دلوقتي.")}
      submitLabel={tr("حفظ الباقة")}
      canSubmit={!!plan && !unchanged}
      pending={pending}
      onSubmit={() => submit(() => adminAssignStorePlanAction({ storeId, planId, billingCycle: cycle }), () => setOpen(false))}
    >
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>{tr("الباقة")}</Label>
          <Select value={planId} onValueChange={setPlanId} dir={tdir()}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={tr("اختار باقة")} />
            </SelectTrigger>
            <SelectContent>
              {plans.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                  {!p.isActive && tr(" (معطّلة)")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{tr("دورة الدفع")}</Label>
          <Tabs value={cycle} onValueChange={(v) => setCycle(v as typeof cycle)} dir={tdir()}>
            <TabsList className="w-full">
              <TabsTrigger value="MONTHLY" className="flex-1">
                {tr("شهري {0}", plan && `· ${fmtMoney(plan.monthlyPrice)}`)}
              </TabsTrigger>
              <TabsTrigger value="YEARLY" className="flex-1">
                {tr("سنوي {0}", plan && `· ${fmtMoney(plan.yearlyPrice)}`)}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>
    </FormDialog>
  );
}
