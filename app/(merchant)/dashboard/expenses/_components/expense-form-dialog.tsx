"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Plus, Repeat, X } from "lucide-react";
import { toast } from "sonner";

import { SaveExpenseAction, SaveRecurringExpenseAction } from "@/actions/expenses/expenses.actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { appleButton } from "@/components/saas-page";
import { compressImage, ONE_MB } from "@/lib/image-compress";
import { uploadImage } from "@/lib/media-upload";
import {
  EXPENSE_CATEGORY_KEYS,
  EXPENSE_METHODS,
  LABEL_MAX,
  NOTE_MAX,
  expenseCategoryLabel,
  expenseMethodLabel,
} from "@/lib/expenses/rules";
import { cn } from "@/lib/utils";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";

export type ExpenseFormValues = {
  category: string;
  label: string;
  /** Pounds, as typed. */
  amount: string;
  method: string;
  branchId: string;
  note: string;
  /** One-off: the day (YYYY-MM-DD). */
  day: string;
  receiptUrl: string;
  /** Monthly: the day of the month. */
  dayOfMonth: string;
};

export type BranchOption = { id: string; name: string };

/** "" in the branch picker = the whole store. */
const WHOLE_STORE = "__store";

/**
 * Add or edit an expense (`kind="expense"`) or a monthly one (`kind="recurring"`).
 * `fromDrawer`: cash taken from a POS drawer — only its kind and note can change.
 */
export function ExpenseFormDialog({
  kind,
  id,
  initial,
  today,
  branches,
  wholeStoreAllowed,
  fromDrawer = false,
  trigger,
  open: openProp,
  onOpenChange,
}: {
  kind: "expense" | "recurring";
  id?: string;
  initial?: Partial<ExpenseFormValues>;
  today: string;
  branches: BranchOption[];
  /** False for a member limited to some branches: an expense is always one of theirs. */
  wholeStoreAllowed: boolean;
  fromDrawer?: boolean;
  /**
   * The button that opens it, drawn here (a button handed down from a server
   * page arrives too late for the trigger and isn't rendered on the server);
   * or leave it out and control it with `open` (from a row menu).
   */
  trigger?: { label: string; look: "filled" | "gray" | "tinted"; icon: "plus" | "repeat" };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const empty: ExpenseFormValues = {
    category: "rent",
    label: "",
    amount: "",
    method: "CASH",
    branchId: wholeStoreAllowed ? "" : (branches[0]?.id ?? ""),
    note: "",
    day: today,
    receiptUrl: "",
    dayOfMonth: "1",
  };
  const start = { ...empty, ...initial };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = (next: boolean) => (onOpenChange ? onOpenChange(next) : setOwnOpen(next));
  const [form, setForm] = useState<ExpenseFormValues>(start);
  // Opened from outside: start from the row's values each time.
  const [seenOpen, setSeenOpen] = useState(open);
  if (open !== seenOpen) {
    setSeenOpen(open);
    if (open) {
      setForm(start);
      setErrors({});
    }
  }
  const [uploading, setUploading] = useState(false);
  const [saving, startSave] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof ExpenseFormValues>(key: K, value: ExpenseFormValues[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const small = await compressImage(file, { maxBytes: 0.8 * ONE_MB, maxWidth: 1600 });
      set("receiptUrl", await uploadImage(small, "casho/uploads/expenses", 5));
    } catch (error) {
      toast.error(trv(error instanceof Error ? error.message : tr("فشل رفع الصورة")));
    } finally {
      setUploading(false);
    }
  }

  const submit = () =>
    startSave(async () => {
      const payload = {
        category: form.category,
        label: form.label,
        amount: form.amount,
        method: form.method,
        branchId: form.branchId,
        note: form.note,
        ...(kind === "expense" ? { day: form.day, receiptUrl: form.receiptUrl } : { dayOfMonth: form.dayOfMonth }),
      };
      const result = kind === "expense" ? await SaveExpenseAction(id ?? null, payload) : await SaveRecurringExpenseAction(id ?? null, payload);
      if (!result.success) {
        setErrors(result.fieldErrors ?? {});
        toast.error(trv(result.message));
        return;
      }
      toast.success(trv(result.message));
      setOpen(false);
      router.refresh();
    });

  const busy = saving || uploading;
  const title =
    kind === "recurring"
      ? id ? tr("تعديل المصروف الشهري") : tr("مصروف شهري ثابت")
      : id ? tr("تعديل المصروف") : tr("مصروف جديد");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
      }}
    >
      {trigger && (
        <DialogTrigger asChild>
          <button type="button" className={appleButton[trigger.look]}>
            {trigger.icon === "repeat" ? <Repeat className="size-4" /> : <Plus className="size-4" />}
            {trigger.label}
          </button>
        </DialogTrigger>
      )}
      <DialogContent dir={tdir()} className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {kind === "recurring"
                ? tr("زي الإيجار والمرتبات: بيتسجّل لوحده في يومه كل شهر، وتقدر تعدّل أو تمسح أي شهر.")
                : fromDrawer
                  ? tr("المبلغ ده اتسحب من درج الكاشير، فهو ثابت زي ما الوردية حسبته. تقدر تغيّر نوعه وملاحظته.")
                  : tr("أي فلوس صرفتها على المتجر غير تمن البضاعة.")}
            </DialogDescription>
          </DialogHeader>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">{tr("نوع المصروف")}</legend>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORY_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={form.category === key}
                  onClick={() => set("category", key)}
                  className={cn(
                    "apple-press h-8 rounded-full px-3 text-[13px]",
                    form.category === key ? "bg-primary font-semibold text-primary-foreground" : "bg-muted text-foreground",
                  )}
                >
                  {expenseCategoryLabel(key)}
                </button>
              ))}
            </div>
            <FieldError message={errors.category} />
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="ex-label">{form.category === "other" ? tr("المصروف ده إيه؟") : tr("تفاصيل (اختياري)")}</Label>
            <Input
              id="ex-label"
              value={form.label}
              onChange={(e) => set("label", e.target.value)}
              maxLength={LABEL_MAX}
              placeholder={form.category === "salaries" ? tr("مثلًا: مرتب أحمد") : form.category === "marketing" ? tr("مثلًا: إعلانات فيسبوك") : undefined}
              aria-invalid={!!errors.label}
            />
            <FieldError message={errors.label} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ex-amount">{tr("المبلغ (ج.م)")}</Label>
              <Input
                id="ex-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
                disabled={fromDrawer}
                aria-invalid={!!errors.amount}
                className="tabular-nums"
              />
              <FieldError message={errors.amount} />
            </div>
            {kind === "expense" ? (
              <div className="space-y-1.5">
                <Label htmlFor="ex-day">{tr("التاريخ")}</Label>
                <Input id="ex-day" type="date" max={today} value={form.day} onChange={(e) => set("day", e.target.value)} disabled={fromDrawer} aria-invalid={!!errors.day} />
                <FieldError message={errors.day} />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="ex-dom">{tr("يوم كام في الشهر؟")}</Label>
                <Select value={form.dayOfMonth} onValueChange={(v) => set("dayOfMonth", v)} dir={tdir()}>
                  <SelectTrigger id="ex-dom" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((d) => (
                      <SelectItem key={d} value={d}>
                        {tr("يوم {0}", d)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={errors.dayOfMonth} />
              </div>
            )}
          </div>

          {!fromDrawer && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ex-method">{tr("دفعته منين؟")}</Label>
                <Select value={form.method} onValueChange={(v) => set("method", v)} dir={tdir()}>
                  <SelectTrigger id="ex-method" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {expenseMethodLabel(m)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {(branches.length > 1 || !wholeStoreAllowed) && (
                <div className="space-y-1.5">
                  <Label htmlFor="ex-branch">{tr("الفرع")}</Label>
                  <Select value={form.branchId || WHOLE_STORE} onValueChange={(v) => set("branchId", v === WHOLE_STORE ? "" : v)} dir={tdir()}>
                    <SelectTrigger id="ex-branch" className="w-full" aria-invalid={!!errors.branchId}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {wholeStoreAllowed && <SelectItem value={WHOLE_STORE}>{tr("المتجر كله")}</SelectItem>}
                      {branches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={errors.branchId} />
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="ex-note">{tr("ملاحظة (اختياري)")}</Label>
            <Textarea id="ex-note" rows={2} value={form.note} onChange={(e) => set("note", e.target.value)} maxLength={NOTE_MAX} />
            <FieldError message={errors.note} />
          </div>

          {kind === "expense" && !fromDrawer && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                aria-label={tr("صورة الإيصال")}
                className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground hover:bg-muted/70"
              >
                {uploading ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : form.receiptUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.receiptUrl} alt="" className="size-full object-cover" />
                ) : (
                  <ImagePlus className="size-5" strokeWidth={1.6} />
                )}
              </button>
              <div className="min-w-0 text-[13px] text-muted-foreground">
                <p>{tr("صورة الإيصال أو الفاتورة (اختياري).")}</p>
                {form.receiptUrl && (
                  <button type="button" onClick={() => set("receiptUrl", "")} className="mt-1 inline-flex items-center gap-1 text-(--sys-red)">
                    <X className="size-3.5" />
                    {tr("شيل الصورة")}
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={busy}>
              {tr("رجوع")}
            </Button>
            <Button type="submit" disabled={busy}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {id ? tr("احفظ") : kind === "recurring" ? tr("أضف المصروف الشهري") : tr("سجّل المصروف")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-[13px] text-(--sys-red)">{trv(message)}</p>;
}
