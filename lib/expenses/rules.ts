import { z } from "zod";
import { tr } from "@/lib/i18n/dashboard";
import { cairoDayKey, cairoMidnight } from "@/app/(merchant)/dashboard/reports/_lib/range";

// ─────────────────────────────────────────────────────────────────────────────
//  Store expenses (المصروفات): what the store spends besides the goods it sells
//  — rent, salaries, ads… — so the reports can show net profit. Pure.
//  Amounts are piasters; days are Cairo days; a month is "YYYY-MM" (Cairo).
// ─────────────────────────────────────────────────────────────────────────────

export const EXPENSE_CATEGORY_KEYS = [
  "rent",
  "salaries",
  "utilities",
  "marketing",
  "shipping",
  "packaging",
  "supplies",
  "maintenance",
  "fees",
  "transport",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORY_KEYS)[number];

/** Labels are read at render time, in the merchant's language. */
export function expenseCategoryLabel(category: string): string {
  switch (category) {
    case "rent": return tr("إيجار");
    case "salaries": return tr("مرتبات");
    case "utilities": return tr("كهربا ومية ونت");
    case "marketing": return tr("إعلانات وتسويق");
    case "shipping": return tr("شحن وتوصيل");
    case "packaging": return tr("تغليف");
    case "supplies": return tr("مستلزمات المحل");
    case "maintenance": return tr("صيانة");
    case "fees": return tr("رسوم وعمولات");
    case "transport": return tr("مواصلات");
    default: return tr("مصروفات تانية");
  }
}

export function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return typeof value === "string" && (EXPENSE_CATEGORY_KEYS as readonly string[]).includes(value);
}

/** What a row shows: the merchant's own label when they typed one, else the category's. */
export function expenseTitle(expense: { category: string; label?: string | null }) {
  return expense.label?.trim() || expenseCategoryLabel(expense.category);
}

export const EXPENSE_METHODS = ["CASH", "WALLET", "BANK", "CARD", "OTHER"] as const;
export type ExpenseMethodKey = (typeof EXPENSE_METHODS)[number];

export function expenseMethodLabel(method: string): string {
  switch (method) {
    case "CASH": return tr("كاش");
    case "WALLET": return tr("محفظة");
    case "BANK": return tr("تحويل بنكي");
    case "CARD": return tr("كارت");
    default: return tr("طريقة تانية");
  }
}

// ── Form input ───────────────────────────────────────────────────────────────

/** 10 million pounds: far above any real expense, well inside an Int of piasters. */
export const EXPENSE_MAX_POUNDS = 10_000_000;
export const LABEL_MAX = 60;
export const NOTE_MAX = 300;

const pounds = z.coerce
  .number({ message: "اكتب المبلغ" })
  .refine((v) => Number.isFinite(v) && v > 0, "اكتب المبلغ")
  .refine((v) => v <= EXPENSE_MAX_POUNDS, "المبلغ كبير جدًا");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `الحد الأقصى ${max} حرف`)
    .optional()
    .transform((v) => v || null);

const baseFields = {
  category: z.enum(EXPENSE_CATEGORY_KEYS, { message: "اختار نوع المصروف" }),
  label: optionalText(LABEL_MAX),
  amount: pounds.transform((v) => Math.round(v * 100)),
  method: z.enum(EXPENSE_METHODS).default("CASH"),
  branchId: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || null),
  note: optionalText(NOTE_MAX),
};

const dayKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "اختار التاريخ")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "اختار التاريخ");

export const expenseSchema = z
  .object({
    ...baseFields,
    day: dayKey,
    receiptUrl: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .transform((v) => v || null)
      .refine((v) => v === null || /^https:\/\//.test(v), "الصورة مش صالحة"),
  })
  .refine((v) => v.category !== "other" || v.label, { message: "اكتب المصروف ده إيه", path: ["label"] });
export type ExpenseInput = z.input<typeof expenseSchema>;

export const recurringSchema = z
  .object({
    ...baseFields,
    dayOfMonth: z.coerce.number().int().min(1, "اختار يوم من ١ لـ ٢٨").max(28, "اختار يوم من ١ لـ ٢٨"),
  })
  .refine((v) => v.category !== "other" || v.label, { message: "اكتب المصروف ده إيه", path: ["label"] });
export type RecurringInput = z.input<typeof recurringSchema>;

/** A drawer expense from the POS: cash, today, in the shift's branch. */
export const drawerExpenseSchema = z
  .object({
    category: baseFields.category,
    label: baseFields.label,
    amount: baseFields.amount,
    note: baseFields.note,
  })
  .refine((v) => v.category !== "other" || v.label, { message: "اكتب المصروف ده إيه", path: ["label"] });

/** The day must not be in the future (Cairo), nor before 2000. */
export function dayAllowed(day: string, now = new Date()) {
  return day >= "2000-01-01" && day <= cairoDayKey(now);
}

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

// ── Months ───────────────────────────────────────────────────────────────────

/** "YYYY-MM" of an instant, in Cairo. */
export const cairoPeriod = (date: Date) => cairoDayKey(date).slice(0, 7);

export const isPeriod = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

export function addMonths(period: string, months: number) {
  const [y, m] = period.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + months, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** [from, to) instants of a Cairo month. */
export function periodBounds(period: string) {
  return { from: cairoMidnight(`${period}-01`), to: cairoMidnight(`${addMonths(period, 1)}-01`) };
}

/** Cairo midnight of a day key, as stored in `spentAt`. */
export const spentAtOf = (day: string) => cairoMidnight(day);

/** The day key a stored `spentAt` stands for. */
export const dayOfSpentAt = (spentAt: Date) => cairoDayKey(spentAt);

// ── Monthly expenses ─────────────────────────────────────────────────────────

/** At most this many months are caught up at once (a store away for a year). */
export const MAX_CATCH_UP_MONTHS = 12;

/**
 * The months a monthly expense still has to record, oldest first: from its
 * first month (or the one after the last recorded) up to this month, this month
 * only once its day has come.
 */
export function duePeriods(
  recurring: { isActive: boolean; startPeriod: string; lastPeriod: string | null; dayOfMonth: number },
  now = new Date(),
): string[] {
  if (!recurring.isActive || !isPeriod(recurring.startPeriod)) return [];
  const today = cairoDayKey(now);
  const current = today.slice(0, 7);
  const lastDue = Number(today.slice(8, 10)) >= recurring.dayOfMonth ? current : addMonths(current, -1);

  let first = recurring.startPeriod;
  if (recurring.lastPeriod && isPeriod(recurring.lastPeriod) && addMonths(recurring.lastPeriod, 1) > first) {
    first = addMonths(recurring.lastPeriod, 1);
  }
  const earliest = addMonths(lastDue, -(MAX_CATCH_UP_MONTHS - 1));
  if (first < earliest) first = earliest;

  const out: string[] = [];
  for (let p = first; p <= lastDue; p = addMonths(p, 1)) out.push(p);
  return out;
}

/** The day a monthly expense lands on in a month. */
export const recurringDay = (period: string, dayOfMonth: number) =>
  `${period}-${String(Math.min(28, Math.max(1, dayOfMonth))).padStart(2, "0")}`;

/** A monthly expense set up today starts this month when its day hasn't passed, else next month. */
export function firstPeriodFor(dayOfMonth: number, now = new Date()) {
  const today = cairoDayKey(now);
  const current = today.slice(0, 7);
  return Number(today.slice(8, 10)) > dayOfMonth ? addMonths(current, 1) : current;
}

// ── Totals ───────────────────────────────────────────────────────────────────

export type CategoryTotal = { category: string; amount: number; count: number };

/** Totals per category, biggest first. */
export function totalsByCategory(rows: { category: string; amount: number; count?: number }[]): CategoryTotal[] {
  const map = new Map<string, CategoryTotal>();
  for (const row of rows) {
    const key = isExpenseCategory(row.category) ? row.category : "other";
    const t = map.get(key) ?? { category: key, amount: 0, count: 0 };
    t.amount += row.amount;
    t.count += row.count ?? 1;
    map.set(key, t);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

/** Gross profit − expenses. */
export const netProfitOf = (grossProfit: number, expenses: number) => Math.round(grossProfit - expenses);

