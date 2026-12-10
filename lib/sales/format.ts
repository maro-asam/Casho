import { SalesCommissionStatus, SubscriptionStatus } from "@prisma/client";
import type { PillTone } from "@/components/saas-page";
import { toWhatsAppDigits } from "@/lib/conversion/conversion-config";
import { intlLocale } from "@/lib/i18n/dashboard/runtime";
import { SALES_TIMEZONE, cairoMonthStart } from "./rules";
import { lazyIntl, tr } from "@/lib/i18n/dashboard";

export { formatMoneyFromPiasters as fmtMoney } from "@/lib/subscriptions";

/** Piasters with an explicit sign ("+٥٠ ج.م." / "-٥٠ ج.م."), bidi-safe. */
export function fmtSignedMoney(piasters: number) {
  return new Intl.NumberFormat(intlLocale(), {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  }).format(piasters / 100);
}

const dateFmt = lazyIntl.date({ dateStyle: "medium", timeZone: SALES_TIMEZONE });
const dateTimeFmt = lazyIntl.date({ dateStyle: "medium", timeStyle: "short", timeZone: SALES_TIMEZONE });
const monthFmt = lazyIntl.date({ month: "long", year: "numeric", timeZone: SALES_TIMEZONE });
const numFmt = lazyIntl.number();
const pctFmt = lazyIntl.number({ style: "percent", maximumFractionDigits: 1 });

export const fmtDate = (d: Date | null | undefined) => (d ? dateFmt.format(d) : "—");
export const fmtDateTime = (d: Date | null | undefined) => (d ? dateTimeFmt.format(d) : "—");
export const fmtNum = (n: number) => numFmt.format(n);
export const fmtPct = (ratio: number) => pctFmt.format(ratio);

/** "2026-10" → "أكتوبر ٢٠٢٦" */
export function fmtCohort(cohortMonth: string | null | undefined) {
  if (!cohortMonth) return "—";
  const [y, m] = cohortMonth.split("-").map(Number);
  return monthFmt.format(new Date(cairoMonthStart(y, m).getTime() + 12 * 3_600_000));
}

const monthNameFmt = lazyIntl.date({ month: "long", timeZone: SALES_TIMEZONE });
const dayMonthFmt = lazyIntl.date({ day: "numeric", month: "long", timeZone: SALES_TIMEZONE });

/** "٨ ديسمبر" (Cairo). */
export const fmtDayMonth = (d: Date) => dayMonthFmt.format(d);

/** Whole pounds from piasters, no decimals: 100000 → "١٬٠٠٠ ج.م". */
export const fmtPounds = (piasters: number) => `${numFmt.format(Math.round(piasters / 100))} ج.م`;
const relativeFmt = lazyIntl.relative({ numeric: "auto" });

/** "2026-10" → "أكتوبر" (chart axis labels). */
export function fmtMonthName(month: string) {
  const [y, m] = month.split("-").map(Number);
  return monthNameFmt.format(new Date(cairoMonthStart(y, m).getTime() + 12 * 3_600_000));
}

/** Whole days from now: "اليوم", "غدًا", "بعد ٣ أيام", "منذ يومين". */
export function fmtRelativeDays(date: Date, now = new Date()) {
  return relativeFmt.format(Math.round((date.getTime() - now.getTime()) / 86_400_000), "day");
}

/** Like fmtRelativeDays, but within a day in hours — "بعد ٥ ساعات" says more than "اليوم" when a trial is about to end. */
export function fmtWhen(date: Date, now = new Date()) {
  const diff = date.getTime() - now.getTime();
  const hours = Math.round(Math.abs(diff) / 3_600_000);
  if (hours < 1) return diff >= 0 ? "خلال ساعة" : "من أقل من ساعة";
  if (hours < 24) {
    // Arabic counts: 3–10 take the plural, 11+ the singular.
    const n = hours === 1 ? "ساعة" : hours === 2 ? "ساعتين" : `${numFmt.format(hours)} ${hours <= 10 ? "ساعات" : "ساعة"}`;
    return diff >= 0 ? `بعد ${n}` : `من ${n}`;
  }
  return fmtRelativeDays(date, now);
}

/** wa.me chat with a prefilled message; Egyptian 01… numbers get the country code. */
export function whatsappLink(phone: string, text: string) {
  return `https://wa.me/${toWhatsAppDigits(phone)}?text=${encodeURIComponent(text)}`;
}

/** Last day the customer is still eligible (eligibleUntil is exclusive). */
export function fmtEligibleThrough(eligibleUntil: Date | null | undefined) {
  return eligibleUntil ? fmtDate(new Date(eligibleUntil.getTime() - 1)) : "—";
}

export const COMMISSION_STATUS_META: Record<SalesCommissionStatus, { label: string; tone: PillTone }> = {
  PENDING: { get label() { return tr("قيد المراجعة"); }, tone: "warning" },
  APPROVED: { get label() { return tr("معتمدة — مستحقة"); }, tone: "info" },
  ON_HOLD: { get label() { return tr("معلّقة"); }, tone: "accent" },
  REJECTED: { get label() { return tr("مرفوضة"); }, tone: "danger" },
  REVERSED: { get label() { return tr("ملغاة"); }, tone: "neutral" },
  PAID: { get label() { return tr("مدفوعة"); }, tone: "success" },
};

export const KIND_LABELS = { get ACQUISITION() { return tr("اكتساب عميل"); }, get RENEWAL() { return tr("تجديد"); }, get BONUS() { return tr("بونص"); } } as const;

export const SUBSCRIPTION_META: Record<SubscriptionStatus, { label: string; tone: PillTone }> = {
  ACTIVE: { get label() { return tr("نشط"); }, tone: "success" },
  GRACE_PERIOD: { get label() { return tr("فترة سماح"); }, tone: "warning" },
  PAST_DUE: { get label() { return tr("متأخر"); }, tone: "danger" },
  CANCELED: { get label() { return tr("ملغي"); }, tone: "neutral" },
  INACTIVE: { get label() { return tr("غير مفعل"); }, tone: "neutral" },
};

export type EligibilityState = "signup" | "eligible" | "expired";

export function eligibilityState(a: { acquiredAt: Date | null; eligibleUntil: Date | null }, now = new Date()): EligibilityState {
  if (!a.acquiredAt || !a.eligibleUntil) return "signup";
  return a.eligibleUntil.getTime() > now.getTime() ? "eligible" : "expired";
}

export const ELIGIBILITY_META: Record<EligibilityState, { label: string; tone: PillTone }> = {
  signup: { get label() { return tr("تسجيل — لم يدفع بعد"); }, tone: "neutral" },
  eligible: { get label() { return tr("مؤهل حاليًا"); }, tone: "success" },
  expired: { get label() { return tr("انتهت الأهلية"); }, tone: "warning" },
};
