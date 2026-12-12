import type { BranchBillingInterval } from "@prisma/client";
import type { PillTone } from "@/components/saas-page";
import type { BranchBillingState } from "@/lib/branches/pricing";
import { lazyIntl, tr } from "@/lib/i18n/dashboard";

/** Money in piasters → "٣٠٠ ج.م" (no decimals when whole). */
export function egp(piasters: number) {
  return lazyIntl
    .number({ style: "currency", currency: "EGP", maximumFractionDigits: piasters % 100 === 0 ? 0 : 2 })
    .format(piasters / 100);
}

/** "٣٠٠ ج.م مرة واحدة" / "٣٠٠ ج.م كل ٣٠ يوم". */
export function priceLine(price: number, interval: BranchBillingInterval | null) {
  if (price === 0) return tr("مجانًا");
  return interval === "MONTHLY" ? tr("{0} كل ٣٠ يوم", egp(price)) : tr("{0} مرة واحدة", egp(price));
}

export const BILLING_STATE_META: Record<BranchBillingState, { label: string; tone: PillTone }> = {
  pending: { get label() { return tr("مستني الدفع"); }, tone: "warning" },
  active: { get label() { return tr("مدفوع شهري"); }, tone: "success" },
  paid_once: { get label() { return tr("مدفوع"); }, tone: "success" },
  past_due: { get label() { return tr("موقوف لعدم الدفع"); }, tone: "danger" },
  canceled: { get label() { return tr("التجديد متوقف"); }, tone: "neutral" },
  ended: { get label() { return tr("الاشتراك خلص"); }, tone: "neutral" },
};

export function shortDate(d: Date | string) {
  return lazyIntl.date({ day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Cairo" }).format(new Date(d));
}
