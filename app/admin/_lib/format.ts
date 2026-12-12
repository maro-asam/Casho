import {
  BalanceTransactionType,
  OrderStatus,
  ServiceRequestStatus,
  SupportRequestStatus,
  TopupMethod,
  TopupRequestStatus,
  UserRole,
} from "@prisma/client";
import type { PillTone } from "@/components/saas-page";
import { lazyIntl, tr } from "@/lib/i18n/dashboard";

// Admin-wide formatting + status vocabularies. Every admin page reads labels and
// tones from here so a status looks the same in tabs, pills and menus.

export { SUBSCRIPTION_META } from "@/lib/sales/format";

const TZ = "Africa/Cairo";
const moneyFmt = lazyIntl.number({ style: "currency", currency: "EGP", maximumFractionDigits: 0 });
const moneyExactFmt = lazyIntl.number({ style: "currency", currency: "EGP", maximumFractionDigits: 2 });
const compactFmt = lazyIntl.number({ notation: "compact", maximumFractionDigits: 1 });
const numFmt = lazyIntl.number();
const dateFmt = lazyIntl.date({ dateStyle: "medium", timeZone: TZ });
const dateTimeFmt = lazyIntl.date({ dateStyle: "medium", timeStyle: "short", timeZone: TZ });
const relFmt = lazyIntl.relative({ numeric: "auto" });

/** Piasters → "١٬٢٣٤ ج.م." (whole pounds unless there are piasters). */
export function fmtMoney(piasters: number) {
  return (piasters % 100 === 0 ? moneyFmt : moneyExactFmt).format(piasters / 100);
}
/** Piasters → compact pounds for chart axes ("١٫٢ ألف"). */
export const fmtMoneyCompact = (piasters: number) => compactFmt.format(piasters / 100);
export const fmtNum = (n: number) => numFmt.format(n);
export const fmtDate = (d: Date | null | undefined) => (d ? dateFmt.format(d) : "—");
export const fmtDateTime = (d: Date | null | undefined) => (d ? dateTimeFmt.format(d) : "—");

/** "منذ ٣ ساعات" / "بعد يومين". */
export function fmtRelative(d: Date | null | undefined, now = new Date()) {
  if (!d) return "—";
  const diffSec = Math.round((d.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 60) return relFmt.format(diffSec, "second");
  if (abs < 3600) return relFmt.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return relFmt.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return relFmt.format(Math.round(diffSec / 86400), "day");
  return fmtDate(d);
}

type Meta = { label: string; tone: PillTone };

export const TOPUP_STATUS_META: Record<TopupRequestStatus, Meta> = {
  PENDING: { get label() { return tr("مستني مراجعة"); }, tone: "warning" },
  APPROVED: { get label() { return tr("اتعتمد"); }, tone: "success" },
  REJECTED: { get label() { return tr("اترفض"); }, tone: "danger" },
};

export const TOPUP_METHOD_LABELS: Record<TopupMethod, string> = {
  get VODAFONE_CASH() { return tr("فودافون كاش"); },
  get INSTAPAY() { return tr("إنستا باي"); },
  get BANK_TRANSFER() { return tr("تحويل بنكي"); },
  KASHIER: "Kashier",
  PAYMOB: "Paymob",
};

export const SERVICE_STATUS_META: Record<ServiceRequestStatus, Meta> = {
  PENDING: { get label() { return tr("جديد"); }, tone: "warning" },
  CONTACTED: { get label() { return tr("تم التواصل"); }, tone: "info" },
  IN_PROGRESS: { get label() { return tr("جاري التنفيذ"); }, tone: "accent" },
  COMPLETED: { get label() { return tr("مكتمل"); }, tone: "success" },
  CANCELED: { get label() { return tr("ملغي"); }, tone: "neutral" },
};

export const SUPPORT_STATUS_META: Record<SupportRequestStatus, Meta> = {
  PENDING: { get label() { return tr("جديد"); }, tone: "warning" },
  OPENED: { get label() { return tr("قيد المتابعة"); }, tone: "info" },
  RESOLVED: { get label() { return tr("اتحل"); }, tone: "success" },
  CLOSED: { get label() { return tr("مقفول"); }, tone: "neutral" },
};

export const ORDER_STATUS_META: Record<OrderStatus, Meta> = {
  PENDING: { get label() { return tr("قيد المراجعة"); }, tone: "warning" },
  PAID: { get label() { return tr("مدفوع"); }, tone: "info" },
  SHIPPED: { get label() { return tr("اتشحن"); }, tone: "accent" },
  DELIVERED: { get label() { return tr("اتسلّم"); }, tone: "success" },
  CANCELED: { get label() { return tr("ملغي"); }, tone: "neutral" },
};

export const TX_TYPE_META: Record<BalanceTransactionType, Meta> = {
  TOPUP: { get label() { return tr("شحن رصيد"); }, tone: "success" },
  SUBSCRIPTION_CHARGE: { get label() { return tr("خصم اشتراك"); }, tone: "info" },
  BONUS: { get label() { return tr("بونص"); }, tone: "accent" },
  MANUAL_ADJUSTMENT: { get label() { return tr("تعديل يدوي"); }, tone: "warning" },
  REFUND: { get label() { return tr("استرجاع"); }, tone: "danger" },
  REFERRAL_REWARD: { get label() { return tr("مكافأة إحالة"); }, tone: "accent" },
  DOMAIN_CHARGE: { get label() { return tr("دومين"); }, tone: "info" },
  DOMAIN_REFUND: { get label() { return tr("استرجاع دومين"); }, tone: "danger" },
  BRANCH_CHARGE: { get label() { return tr("رسوم فرع"); }, tone: "info" },
};

export const ROLE_META: Record<UserRole, Meta> = {
  USER: { get label() { return tr("تاجر"); }, tone: "neutral" },
  ADMIN: { get label() { return tr("أدمن"); }, tone: "info" },
  SUPER_ADMIN: { get label() { return tr("سوبر أدمن"); }, tone: "accent" },
  SALES: { get label() { return tr("مندوب مبيعات"); }, tone: "success" },
  MEDIA_BUYER: { get label() { return tr("ميديا باير"); }, tone: "warning" },
};

export const SECURITY_EVENT_META: Record<string, Meta> = {
  LOGIN_SUCCESS: { get label() { return tr("دخول ناجح"); }, tone: "success" },
  LOGIN_FAILURE: { get label() { return tr("محاولة دخول فاشلة"); }, tone: "danger" },
  LOGOUT: { get label() { return tr("تسجيل خروج"); }, tone: "neutral" },
  PASSWORD_CHANGED: { get label() { return tr("تغيير كلمة المرور"); }, tone: "info" },
  PASSWORD_RESET_REQUESTED: { get label() { return tr("طلب استعادة كلمة المرور"); }, tone: "warning" },
  ACCOUNT_LOCKED: { get label() { return tr("قفل الحساب"); }, tone: "danger" },
  SESSION_REVOKED: { get label() { return tr("إنهاء جلسة"); }, tone: "warning" },
  LOGIN_BLOCKED: { get label() { return tr("دخول محظور"); }, tone: "danger" },
  PASSWORD_RESET_COMPLETED: { get label() { return tr("استعادة كلمة المرور"); }, tone: "info" },
  ALL_SESSIONS_REVOKED: { get label() { return tr("إنهاء كل الجلسات"); }, tone: "warning" },
  ROLE_CHANGED: { get label() { return tr("تغيير الصلاحية"); }, tone: "accent" },
  ACCOUNT_DELETED: { get label() { return tr("حذف حساب"); }, tone: "danger" },
  STORE_DELETED: { get label() { return tr("حذف متجر"); }, tone: "danger" },
  BRANCH_CREATED: { get label() { return tr("إنشاء فرع"); }, tone: "neutral" },
  BRANCH_ACTIVATED: { get label() { return tr("تفعيل فرع"); }, tone: "neutral" },
  BRANCH_DEACTIVATED: { get label() { return tr("تعطيل فرع"); }, tone: "neutral" },
  BRANCH_DELETED: { get label() { return tr("حذف فرع"); }, tone: "neutral" },
  MEMBER_BRANCHES_CHANGED: { get label() { return tr("تعديل فروع عضو"); }, tone: "neutral" },
  ORDER_TRACK_FAILED: { get label() { return tr("بحث فاشل عن طلب"); }, tone: "warning" },
  ANALYTICS_JOURNEY_VIEWED: { get label() { return tr("فتح رحلة زائر (التحليلات)"); }, tone: "info" },
  ANALYTICS_EXPORTED: { get label() { return tr("تصدير تقرير تحليلات"); }, tone: "info" },
  ANALYTICS_SETTINGS_CHANGED: { get label() { return tr("تعديل إعدادات التحليلات"); }, tone: "accent" },
  ANALYTICS_DATA_DELETED: { get label() { return tr("حذف بيانات تحليلات"); }, tone: "danger" },
  ANALYTICS_FUNNEL_CHANGED: { get label() { return tr("تعديل funnel"); }, tone: "neutral" },
  ANALYTICS_COST_CHANGED: { get label() { return tr("تعديل تكلفة حملة"); }, tone: "neutral" },
  LEADS_EXPORTED: { get label() { return tr("تصدير ليدز"); }, tone: "info" },
  LEADS_IMPORTED: { get label() { return tr("استيراد ليدز"); }, tone: "info" },
  LEADS_BULK_ASSIGNED: { get label() { return tr("إسناد ليدز بالجملة"); }, tone: "neutral" },
  LEADS_BULK_STATUS: { get label() { return tr("تغيير حالة ليدز بالجملة"); }, tone: "neutral" },
  LEAD_DELETED: { get label() { return tr("مسح ليد"); }, tone: "danger" },
  LEAD_LINKED: { get label() { return tr("ربط ليد بحساب تاجر"); }, tone: "accent" },
  // TEMP: plans bought from the landing pricing cards (lib/payments/plan-checkout.ts).
  PLAN_CHECKOUT_STARTED: { get label() { return tr("بدأ دفع باقة من الموقع"); }, tone: "neutral" },
  PLAN_CHECKOUT_PAID: { get label() { return tr("دفع باقة من الموقع"); }, tone: "success" },
};

export function securityEventMeta(event: string): Meta {
  return SECURITY_EVENT_META[event] ?? { label: event, tone: "neutral" };
}

/** Enum guard for URL params: `pickEnum(OrderStatus, raw)`. */
export function pickEnum<T extends string>(values: Record<string, T>, raw: string | undefined): T | undefined {
  return raw && (Object.values(values) as string[]).includes(raw) ? (raw as T) : undefined;
}

/** Short, readable device name from a user-agent. */
export function deviceLabel(ua: string | null | undefined) {
  if (!ua) return tr("جهاز غير معروف");
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return [browser, os].filter(Boolean).join(" · ") || tr("متصفح");
}
