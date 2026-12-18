"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Banknote, Gift, Loader2, Minus, MoreHorizontal, Pencil, Plus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import type { SalesCommissionStatus } from "@prisma/client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  assignCustomerToSalesRepAction,
  cancelRepAdjustmentAction,
  createCommissionAdjustmentAction,
  createRepAdjustmentAction,
  createSalesRepAction,
  recordSalesPayoutAction,
  rejectWithdrawalRequestAction,
  setSalesRepStatusAction,
  updateCommissionStatusAction,
  updateSalesRepAction,
  type SalesActionResult,
} from "@/actions/admin/sales.actions";
import { appleButton, appleMenu } from "@/components/saas-page";
import { COMMISSION_ACTIONS, availableCommissionActions, type CommissionAction } from "@/lib/sales/workflow";
import { formatMoneyFromPiasters } from "@/lib/subscriptions";
import { cn } from "@/lib/utils";
import { dateTimeFormat, tr, tdir, trv, bilingual } from "@/lib/i18n/dashboard";

/** Runs an admin sales action from a form: toast, refresh, field errors. */
export function useSalesForm(action: (input: unknown) => Promise<SalesActionResult>, onDone?: () => void) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(input: Record<string, unknown>) {
    startTransition(async () => {
      try {
        const res = await action(input);
        setErrors(res.fieldErrors ?? {});
        if (!res.success) {
          toast.error(trv(res.message));
          return;
        }
        toast.success(trv(res.message));
        onDone?.();
        router.refresh();
      } catch {
        toast.error(tr("مش مسموح أو حصلت مشكلة — جرّب تاني"));
      }
    });
  }
  return { submit, pending, errors };
}

export function formValues(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
}

/** Label above a filled field; the error sits at the field, in red. */
export function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      {children}
      {error && <p className="text-[13px] text-(--sys-red)">{trv(error)}</p>}
    </div>
  );
}

/** Dialog footer: Cancel leading, the verb trailing. Destructive confirmations fill red. */
export function SubmitRow({ pending, label, destructive }: { pending: boolean; label: string; destructive?: boolean }) {
  return (
    <DialogFooter className="gap-2 pt-2">
      <DialogClose asChild>
        <button type="button" className={cn(appleButton.tinted, "h-11 px-5")}>
          {tr("إلغاء")}
        </button>
      </DialogClose>
      <button
        type="submit"
        disabled={pending}
        className={destructive ? cn(appleButton.destructiveFilled, "h-11 px-5 text-[15px]") : cn(appleButton.filled, "h-11")}
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? `${label}…` : label}
      </button>
    </DialogFooter>
  );
}

// ─── Sales reps ─────────────────────────────────────────────────────────────

/** `campaign` = the running campaign when it still has seats — offers to seat the new rep. */
export function CreateRepDialog({ campaign }: { campaign?: { name: string; seatsLeft: number } | null }) {
  const [open, setOpen] = useState(false);
  const [join, setJoin] = useState(true);
  const { submit, pending, errors } = useSalesForm(createSalesRepAction, () => setOpen(false));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={cn(appleButton.filled, "h-9 px-4")}>
          <Plus className="size-4" strokeWidth={2.4} />
          {tr("إضافة مندوب")}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tr("مندوب مبيعات جديد")}</DialogTitle>
          <DialogDescription>
            {tr("حساب مبيعات بس — مالوش متجر. بعد الإنشاء ابعتله")} <strong>{tr("رابط الدخول")}</strong> {tr("من صفحته مع البريد وكلمة المرور المؤقتة (يقدر يغيرها من \"نسيت كلمة المرور\"). رابط الإحالة ده للتجار مش ليه.")}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => submit(formValues(e))}>
          <Field label={tr("الاسم")} name="name" error={errors.name}>
            <Input id="name" name="name" required />
          </Field>
          <Field label={tr("البريد الإلكتروني")} name="email" error={errors.email}>
            <Input id="email" name="email" type="email" dir="ltr" required />
          </Field>
          <Field label={tr("الموبايل (اختياري)")} name="phone" error={errors.phone}>
            <Input id="phone" name="phone" dir="ltr" placeholder="01xxxxxxxxx" />
          </Field>
          <Field label={tr("كلمة مرور مؤقتة")} name="password" error={errors.password}>
            <Input id="password" name="password" type="text" dir="ltr" required minLength={8} autoComplete="new-password" />
          </Field>
          <Field label={tr("ملاحظات داخلية (اختياري)")} name="notes" error={errors.notes}>
            <Textarea id="notes" name="notes" rows={2} />
          </Field>
          {campaign && campaign.seatsLeft > 0 && (
            <label className="flex cursor-pointer items-center gap-3 rounded-[12px] bg-(--fill-3) px-3.5 py-3">
              <span className="min-w-0 flex-1 text-[15px]">
                <span className="block font-medium">{tr("ضمّه لـ{0}", campaign.name)}</span>
                <span className="text-[13px] text-muted-foreground">
                  {tr("فاضل {0} {1} في العرض.", campaign.seatsLeft, campaign.seatsLeft === 1 ? tr("مكان") : tr("أماكن"))}
                </span>
              </span>
              <Switch checked={join} onCheckedChange={setJoin} aria-label={tr("ضمّه لـ{0}", campaign.name)} className="apple-switch" />
              {join && <input type="hidden" name="joinCampaign" value="on" />}
            </label>
          )}
          <SubmitRow pending={pending} label={tr("إنشاء الحساب")} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditRepDialog({
  rep,
}: {
  rep: { id: string; name: string | null; email: string; phone: string | null; notes: string | null };
}) {
  const [open, setOpen] = useState(false);
  const { submit, pending, errors } = useSalesForm(updateSalesRepAction, () => setOpen(false));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={cn(appleButton.tinted, "text-primary")}>
          <Pencil className="size-4" />
          {tr("تعديل البيانات")}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tr("تعديل بيانات المندوب")}</DialogTitle>
          <DialogDescription>
            {tr("لو غيّرت البريد، المندوب هيدخل بالبريد الجديد بنفس كلمة المرور من دلوقتي. كود الإحالة ثابت ومبيتغيرش.")}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => submit({ ...formValues(e), salesRepId: rep.id })}>
          <Field label={tr("الاسم")} name="name" error={errors.name}>
            <Input id="name" name="name" defaultValue={rep.name ?? ""} required />
          </Field>
          <Field label={tr("البريد الإلكتروني (بيدخل بيه)")} name="email" error={errors.email}>
            <Input id="email" name="email" type="email" dir="ltr" defaultValue={rep.email} required autoComplete="off" />
          </Field>
          <Field label={tr("الموبايل")} name="phone" error={errors.phone}>
            <Input id="phone" name="phone" dir="ltr" defaultValue={rep.phone ?? ""} />
          </Field>
          <Field label={tr("ملاحظات داخلية")} name="notes" error={errors.notes}>
            <Textarea id="notes" name="notes" rows={3} defaultValue={rep.notes ?? ""} />
          </Field>
          <SubmitRow pending={pending} label={tr("حفظ")} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RepStatusDialog({ salesRepId, status }: { salesRepId: string; status: "ACTIVE" | "DISABLED" }) {
  const [open, setOpen] = useState(false);
  const next = status === "ACTIVE" ? "DISABLED" : "ACTIVE";
  const { submit, pending, errors } = useSalesForm(setSalesRepStatusAction, () => setOpen(false));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={next === "DISABLED" ? appleButton.destructive : cn(appleButton.tinted, "text-primary")}>
          {next === "DISABLED" ? tr("إيقاف الحساب") : tr("إعادة التفعيل")}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{next === "DISABLED" ? tr("إيقاف المندوب") : tr("إعادة تفعيل المندوب")}</DialogTitle>
          <DialogDescription>
            {next === "DISABLED"
              ? tr("هيتقفل دخوله فورًا ورابط الإحالة هيبطل ينسب تسجيلات جديدة. عملاؤه وعمولاته السابقة محفوظة، وأي عمولة جديدة هتتسجل معلّقة لحد ما تقرر.")
              : tr("هيقدر يدخل تاني ورابطه هيرجع يشتغل.")}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => submit({ ...formValues(e), salesRepId, status: next })}>
          <Field label={tr("السبب")} name="reason" error={errors.reason}>
            <Textarea id="reason" name="reason" rows={2} required minLength={5} />
          </Field>
          <SubmitRow pending={pending} label={next === "DISABLED" ? tr("إيقاف الحساب") : tr("إعادة التفعيل")} destructive={next === "DISABLED"} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Attribution ────────────────────────────────────────────────────────────

type RepOption = { id: string; label: string };

/** Super admins only: the start days they can credit a rep from (YYYY-MM-DD, Cairo). */
export type CreditChoices = { thisMonth: string; lastMonth: string; today: string };
type CreditPick = "thisMonth" | "lastMonth" | "custom" | "none";

const dayLabel = (key: string) =>
  dateTimeFormat({ day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`));

export function AssignCustomerDialog({
  reps,
  customerUserId,
  customerLabel,
  currentRepId,
  triggerLabel,
  trigger = "inline",
  credit,
  defaultCredit = "none",
}: {
  reps: RepOption[];
  customerUserId?: string;
  /** Who is being assigned, shown in the dialog (rows that open it for one customer). */
  customerLabel?: string;
  currentRepId?: string;
  triggerLabel: string;
  /** `page`: a gray capsule on the grouped background; `row`: a compact capsule in a list row; `inline`: inside a card. */
  trigger?: "page" | "row" | "inline";
  /** Set for super admins: they may credit the rep for payments already made. */
  credit?: CreditChoices;
  defaultCredit?: CreditPick;
}) {
  const [open, setOpen] = useState(false);
  const [repId, setRepId] = useState("");
  const [pick, setPick] = useState<CreditPick>(credit ? defaultCredit : "none");
  const [customDay, setCustomDay] = useState(credit?.thisMonth ?? "");
  const [moveEarned, setMoveEarned] = useState(false);
  const { submit, pending, errors } = useSalesForm(assignCustomerToSalesRepAction, () => setOpen(false));
  // A super admin may pick the current rep too, to credit them for earlier payments.
  const choices = credit ? reps : reps.filter((r) => r.id !== currentRepId);
  const creditFrom =
    !credit || pick === "none" ? "" : pick === "custom" ? customDay : pick === "thisMonth" ? credit.thisMonth : credit.lastMonth;
  const moving = !!currentRepId;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={
            trigger === "page"
              ? cn(appleButton.gray, "text-primary")
              : trigger === "row"
                ? cn(appleButton.tinted, "h-8 px-3 text-[13px] text-primary")
                : cn(appleButton.tinted, "text-primary")
          }
        >
          {trigger === "page" ? (
            <UserPlus className="size-4" />
          ) : moving ? (
            <ArrowLeftRight className="size-3.5" />
          ) : (
            <UserPlus className="size-3.5" />
          )}
          {triggerLabel}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{moving ? tr("نقل العميل لمندوب تاني") : tr("نسب عميل لمندوب")}</DialogTitle>
          <DialogDescription>
            {credit
              ? tr("تقدر تحسب للمندوب الدفعات اللي العميل دفعها من تاريخ تختاره، لو محدش أخد عليها عمولة. العمولات اللي اتسجلت لمندوب تاني بتفضل معاه، إلا لو العميل كان متنسب له بالغلط. القرار بيتسجل باسمك والسبب.")
              : tr("العمولات اللي اتسجلت قبل كده بتفضل مع المندوب اللي كسبها. الدفعات الجاية بس هي اللي هتتحسب للمندوب الجديد. القرار بيتسجل باسمك والسبب.")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            const v = formValues(e);
            submit({
              ...v,
              toSalesRepId: repId,
              creditFrom,
              moveEarned: !!creditFrom && !!currentRepId && moveEarned,
              ...(customerUserId ? { customerUserId } : { customerEmail: v.customerEmail }),
            });
          }}
        >
          {customerLabel && <p className="rounded-xl bg-(--fill-3) px-3.5 py-2.5 text-[15px] font-medium">{customerLabel}</p>}
          {!customerUserId && (
            <Field label={tr("بريد التاجر")} name="customerEmail" error={errors.customerEmail}>
              <Input id="customerEmail" name="customerEmail" type="email" dir="ltr" required />
            </Field>
          )}
          <Field label={tr("المندوب")} name="toSalesRepId" error={errors.toSalesRepId}>
            <Select value={repId} onValueChange={setRepId} dir={tdir()}>
              <SelectTrigger id="toSalesRepId" className="w-full">
                <SelectValue placeholder={tr("اختار مندوب نشط")} />
              </SelectTrigger>
              <SelectContent>
                {choices.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label}
                    {r.id === currentRepId ? tr(" (الحالي)") : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {credit && (
            <Field label={tr("الدفعات تتحسب له من")} name="creditFrom" error={errors.creditFrom}>
              <Select value={pick} onValueChange={(v) => setPick(v as CreditPick)} dir={tdir()}>
                <SelectTrigger id="creditFrom" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="thisMonth">{tr("من أول الشهر ده ({0})", dayLabel(credit.thisMonth))}</SelectItem>
                  <SelectItem value="lastMonth">{tr("من أول الشهر اللي فات ({0})", dayLabel(credit.lastMonth))}</SelectItem>
                  <SelectItem value="custom">{tr("من تاريخ تاني")}</SelectItem>
                  <SelectItem value="none">{tr("الدفعات الجاية بس")}</SelectItem>
                </SelectContent>
              </Select>
              {pick === "custom" && (
                <Input
                  type="date"
                  dir="ltr"
                  aria-label={tr("تاريخ بداية الحساب")}
                  value={customDay}
                  max={credit.today}
                  onChange={(e) => setCustomDay(e.target.value)}
                  required
                  className="mt-2"
                />
              )}
            </Field>
          )}
          {credit && moving && pick !== "none" && (
            <label className="flex cursor-pointer items-center gap-3 rounded-[12px] bg-(--fill-3) px-3.5 py-3">
              <span className="min-w-0 flex-1 text-[15px]">
                <span className="block font-medium">{tr("العميل كان متنسب لمندوب غلط")}</span>
                <span className="text-[13px] text-muted-foreground">
                  {tr("انقل للمندوب ده العمولات اللي اتسجلت لمندوب تاني على الدفعات من التاريخ ده. لو كانت اتصرفت، بيتسجل خصم على المندوب القديم ومكافأة للجديد في الصرف الجاي.")}
                </span>
              </span>
              <Switch checked={moveEarned} onCheckedChange={setMoveEarned} aria-label={tr("العميل كان متنسب لمندوب غلط")} className="apple-switch" />
            </label>
          )}
          <Field label={tr("سبب القرار")} name="reason" error={errors.reason}>
            <Textarea id="reason" name="reason" rows={3} required minLength={5} />
          </Field>
          <SubmitRow pending={pending} label={moving ? tr("نقل العميل") : tr("نسب العميل")} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Commission review ──────────────────────────────────────────────────────

export function CommissionActions({ commissionId, status, net }: { commissionId: string; status: SalesCommissionStatus; net: number }) {
  const [dialog, setDialog] = useState<CommissionAction | "adjust" | null>(null);
  const close = () => setDialog(null);
  const statusForm = useSalesForm(updateCommissionStatusAction, close);
  const adjustForm = useSalesForm(createCommissionAdjustmentAction, close);
  const actions = availableCommissionActions(status);
  const isDestructive = (a: CommissionAction) => a === "reject" || a === "reverse";
  const destructive = actions.filter(isDestructive);
  const safe = actions.filter((a) => !isDestructive(a));
  const canAdjust = status !== "REJECTED" && status !== "REVERSED";
  if (!actions.length && !canAdjust) return null;

  const current = dialog && dialog !== "adjust" ? COMMISSION_ACTIONS[dialog] : null;

  return (
    <>
      <DropdownMenu dir={tdir()}>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={tr("إجراءات العمولة")} className={appleButton.more}>
            <MoreHorizontal className="size-[18px]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={appleMenu}>
          {/* Safe changes first, then the adjustment, destructive ones last behind a separator. */}
          {safe.map((a) => (
            <DropdownMenuItem key={a} onSelect={() => setDialog(a)}>
              {trv(COMMISSION_ACTIONS[a].label)}
            </DropdownMenuItem>
          ))}
          {canAdjust && <DropdownMenuItem onSelect={() => setDialog("adjust")}>{tr("تسوية (+/−)")}</DropdownMenuItem>}
          {destructive.length > 0 && (safe.length > 0 || canAdjust) && <DropdownMenuSeparator />}
          {destructive.map((a) => (
            <DropdownMenuItem key={a} variant="destructive" onSelect={() => setDialog(a)}>
              {a === "reverse" ? tr("إلغاء العمولة") : trv(COMMISSION_ACTIONS[a].label)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={!!current} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialog === "reverse" ? tr("إلغاء العمولة") : tr("{0} العمولة", trv(current?.label ?? ""))}</DialogTitle>
            <DialogDescription>
              {dialog === "reverse"
                ? tr("العمولة هتتلغي وتفضل في السجل. العمولة المدفوعة مينفعش تتلغي — استخدم تسوية بالسالب وهتتخصم من الصرف الجاي.")
                : dialog === "reinstate"
                  ? tr("العمولة هترجع معتمدة وتدخل في مستحقات المندوب اللي عليها (لو موقوف هترجع معلّقة). لو العميل كان متنسب له بالغلط، انقلها بعد كده من «نقل لمندوب تاني». التغيير بيتسجل باسمك.")
                  : tr("التغيير بيتسجل باسمك في سجل الإجراءات.")}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(e) => statusForm.submit({ ...formValues(e), commissionId, action: dialog })}>
            <Field label={current?.reasonRequired ? tr("السبب") : tr("ملاحظة (اختياري)")} name="reason" error={statusForm.errors.reason}>
              <Textarea id="reason" name="reason" rows={2} required={current?.reasonRequired} minLength={current?.reasonRequired ? 5 : undefined} />
            </Field>
            <SubmitRow
              pending={statusForm.pending}
              label={dialog === "reverse" ? tr("إلغاء العمولة") : current ? tr("{0} العمولة", trv(current.label)) : tr("تأكيد")}
              destructive={dialog === "reject" || dialog === "reverse"}
            />
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "adjust"} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tr("تسوية على العمولة")}</DialogTitle>
            <DialogDescription>
              {tr("الصافي الحالي {0}. اكتب مبلغ موجب للإضافة أو سالب للخصم — الصافي مينفعش يقل عن صفر. العمولة الأصلية بتفضل زي ما هي.", formatMoneyFromPiasters(net))}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(e) => adjustForm.submit({ ...formValues(e), commissionId })}>
            <Field label={tr("المبلغ بالجنيه")} name="amountEgp" error={adjustForm.errors.amountEgp}>
              <Input id="amountEgp" name="amountEgp" type="number" step="0.01" dir="ltr" required />
            </Field>
            <Field label={tr("السبب")} name="reason" error={adjustForm.errors.reason}>
              <Textarea id="reason" name="reason" rows={2} required minLength={5} />
            </Field>
            <SubmitRow pending={adjustForm.pending} label={tr("تسجيل التسوية")} />
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Bonuses & deductions ───────────────────────────────────────────────────

const REP_ADJUSTMENT_COPY = {
  BONUS: {
    get trigger() { return tr("مكافأة"); },
    get title() { return tr("مكافأة لـ"); },
    get description() { return tr("هتتضاف على المستحق وتتصرف مع التحويل الجاي. المندوب هيشوفها في صفحة عمولاته بالسبب اللي هتكتبه."); },
    get submit() { return tr("إضافة المكافأة"); },
  },
  DEDUCTION: {
    get trigger() { return bilingual({ ar: "خصم", en: "Deduction" }); },
    get title() { return tr("خصم من "); },
    get description() { return tr("هيتخصم من المستحق في التحويل الجاي — ولو أكبر من المستحق دلوقتي، الباقي بيتخصم من اللي بعده. المندوب هيشوف الخصم والسبب."); },
    get submit() { return tr("تسجيل الخصم"); },
  },
} as const;

/** Adds a bonus or a deduction to the rep's account — one trigger per kind. */
export function RepAdjustmentDialog({ salesRepId, repName, kind }: { salesRepId: string; repName: string; kind: "BONUS" | "DEDUCTION" }) {
  const [open, setOpen] = useState(false);
  const { submit, pending, errors } = useSalesForm(createRepAdjustmentAction, () => setOpen(false));
  const copy = REP_ADJUSTMENT_COPY[kind];
  const bonus = kind === "BONUS";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={bonus ? cn(appleButton.tinted, "text-primary") : appleButton.destructive}>
          {bonus ? <Gift className="size-4" /> : <Minus className="size-4" strokeWidth={2.4} />}
          {copy.trigger}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {copy.title}
            {repName}
          </DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => submit({ ...formValues(e), salesRepId, kind })}>
          <Field label={tr("المبلغ بالجنيه")} name="amountEgp" error={errors.amountEgp}>
            <Input id="amountEgp" name="amountEgp" type="number" min="0.01" step="0.01" inputMode="decimal" dir="ltr" required />
          </Field>
          <Field label={tr("السبب (المندوب هيشوفه)")} name="reason" error={errors.reason}>
            <Textarea
              id="reason"
              name="reason"
              rows={2}
              required
              minLength={5}
              placeholder={bonus ? tr("مثلاً: أفضل مندوب في الشهر") : tr("مثلاً: سلفة اتصرفت مقدمًا")}
            />
          </Field>
          <SubmitRow pending={pending} label={copy.submit} destructive={!bonus} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Cancels a bonus/deduction no payout has settled yet. */
export function CancelRepAdjustmentButton({ adjustmentId, kind }: { adjustmentId: string; kind: "BONUS" | "DEDUCTION" }) {
  const [open, setOpen] = useState(false);
  const { submit, pending, errors } = useSalesForm(cancelRepAdjustmentAction, () => setOpen(false));
  const label = kind === "BONUS" ? tr("إلغاء المكافأة") : tr("إلغاء الخصم");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={cn(appleButton.tinted, "h-8 shrink-0 px-3 text-[13px]")}>
          {tr("إلغاء")}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>{tr("هيطلع من المستحق ويفضل في السجل كملغي. المندوب هيشوفه ملغي بالسبب.")}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => submit({ ...formValues(e), adjustmentId })}>
          <Field label={tr("السبب")} name="reason" error={errors.reason}>
            <Textarea id="reason" name="reason" rows={2} required minLength={5} />
          </Field>
          <SubmitRow pending={pending} label={label} destructive />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Payouts ────────────────────────────────────────────────────────────────

/** The rep's open withdrawal request, shown in the payout dialog (the payout settles it). */
export type PayoutRequestInfo = { amount: number; method: string; account: string; note: string | null };

export function RecordPayoutDialog({
  salesRepId,
  repName,
  payable,
  request,
}: {
  salesRepId: string;
  repName: string;
  payable: number;
  request?: PayoutRequestInfo | null;
}) {
  const [open, setOpen] = useState(false);
  const { submit, pending, errors } = useSalesForm(recordSalesPayoutAction, () => setOpen(false));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" disabled={payable <= 0} className={cn(appleButton.tinted, "text-primary")}>
          <Banknote className="size-4" />
          {tr("تسجيل صرف")}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tr("تسجيل صرف لـ {0}", repName)}</DialogTitle>
          <DialogDescription>
            {tr("سجّل التحويل بعد ما يتم فعلًا. هيتسوّى كل المستحق ({0}) — العمولات المعتمدة هتتحول لـ \"مدفوعة\"، والمكافآت والخصومات المفتوحة هتتقفل معاه.", formatMoneyFromPiasters(payable))}
          </DialogDescription>
        </DialogHeader>
        {request && (
          <div className="space-y-0.5 rounded-[12px] bg-(--fill-3) p-3 text-[14px] leading-6">
            <p className="font-semibold">
              {tr("طالب سحب {0} على {1}", formatMoneyFromPiasters(request.amount), request.method)}
            </p>
            <p dir="auto" className="font-mono text-[13px] select-all">
              {request.account}
            </p>
            {request.note && <p className="text-[13px] text-muted-foreground">{request.note}</p>}
            {request.amount !== payable && (
              <p className="text-[13px] text-muted-foreground">{tr("المستحق اتغيّر من وقت الطلب — الصرف بيتسجّل بالمستحق دلوقتي.")}</p>
            )}
            <p className="text-[13px] text-muted-foreground">{tr("تسجيل الصرف بيقفل الطلب ويبعتله إشعار.")}</p>
          </div>
        )}
        <form className="space-y-4" onSubmit={(e) => submit({ ...formValues(e), salesRepId, expectedTotal: payable })}>
          <Field label={tr("تاريخ التحويل")} name="paidAt" error={errors.paidAt}>
            <Input id="paidAt" name="paidAt" type="date" dir="ltr" defaultValue={today} max={today} required />
          </Field>
          <Field label={tr("طريقة الدفع")} name="method" error={errors.method}>
            <Input id="method" name="method" placeholder={tr("تحويل بنكي / فودافون كاش / إنستا باي")} defaultValue={request?.method} required />
          </Field>
          <Field label={tr("رقم مرجعي للتحويل")} name="reference" error={errors.reference}>
            <Input id="reference" name="reference" dir="ltr" />
          </Field>
          <Field label={tr("ملاحظة")} name="note" error={errors.note}>
            <Textarea id="note" name="note" rows={2} />
          </Field>
          <SubmitRow pending={pending} label={tr("تأكيد صرف {0}", formatMoneyFromPiasters(payable))} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Turns down a rep's withdrawal request; the reason goes to the rep (bell + email). */
export function RejectWithdrawalDialog({ requestId, repName, amount }: { requestId: string; repName: string; amount: number }) {
  const [open, setOpen] = useState(false);
  const { submit, pending, errors } = useSalesForm(rejectWithdrawalRequestAction, () => setOpen(false));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={appleButton.destructive}>
          {tr("رفض")}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tr("رفض طلب سحب {0}", repName)}</DialogTitle>
          <DialogDescription>
            {tr("طلب سحب {0}. مستحقاته مش هتتغيّر، والمندوب هيشوف السبب ويقدر يطلب تاني.", formatMoneyFromPiasters(amount))}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => submit({ ...formValues(e), requestId })}>
          <Field label={tr("السبب")} name="reason" error={errors.reason}>
            <Textarea id="reason" name="reason" rows={3} placeholder={tr("مثلًا: رقم المحفظة مش صحيح، ابعته تاني")} required />
          </Field>
          <SubmitRow pending={pending} label={tr("رفض الطلب")} destructive />
        </form>
      </DialogContent>
    </Dialog>
  );
}
