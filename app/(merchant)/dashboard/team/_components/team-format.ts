import { lazyIntl, tr } from "@/lib/i18n/dashboard";

const rtf = lazyIntl.relative({ numeric: "auto" });
const dateFormat = lazyIntl.date({ day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Cairo" });
const dateTimeFormat = lazyIntl.date({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

/** "من ٣ ساعات" — or "لسه مدخلش" when the person never signed in. */
export function lastSeen(date: Date | string | null | undefined, now = Date.now()): string {
  if (!date) return tr("لسه مدخلش");
  const diff = (new Date(date).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return tr("دلوقتي");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return dateFormat.format(new Date(date));
}

export const formatDate = (date: Date | string) => dateFormat.format(new Date(date));
export const formatDateTime = (date: Date | string) => dateTimeFormat.format(new Date(date));

export const displayName = (p: { name: string | null; email: string }) => p.name?.trim() || p.email;

/** What a log row says, in a sentence fragment ("غيّر الصلاحيات"). */
export function activityLabel(action: string): string {
  switch (action) {
    case "member.created":
      return tr("ضاف عضو للفريق");
    case "member.invited":
      return tr("بعت دعوة");
    case "member.updated":
      return tr("عدّل بيانات عضو");
    case "member.permissions_changed":
      return tr("غيّر الصلاحيات");
    case "member.branches_changed":
      return tr("غيّر الفروع");
    case "member.activated":
      return tr("شغّل حساب");
    case "member.deactivated":
      return tr("وقّف حساب");
    case "member.password_reset":
      return tr("غيّر كلمة السر");
    case "member.removed":
      return tr("شال عضو من الفريق");
    case "product.created":
      return tr("ضاف منتج");
    case "product.updated":
      return tr("عدّل منتج");
    case "product.deleted":
      return tr("حذف منتج");
    case "inventory.adjusted":
      return tr("عدّل كميات المخزون");
    case "inventory.received":
      return tr("استلم بضاعة من مورد");
    case "transfer.requested":
      return tr("طلب تحويل مخزون");
    case "transfer.approved":
      return tr("وافق على تحويل");
    case "transfer.rejected":
      return tr("رفض تحويل");
    case "transfer.cancelled":
      return tr("لغى تحويل");
    case "transfer.shipped":
      return tr("شحن تحويل");
    case "transfer.received":
      return tr("استلم تحويل");
    case "branch.created":
      return tr("فتح فرع");
    case "branch.updated":
      return tr("عدّل فرع");
    case "branch.deleted":
      return tr("مسح فرع");
    case "branch.paid":
      return tr("دفع رسوم فرع");
    case "branch.renewal_failed":
      return tr("تجديد فرع مكملش");
    case "pos.refund":
      return tr("عمل مرتجع من الكاشير");
    case "pos.shift_closed":
      return tr("قفل وردية");
    case "order.cancelled":
      return tr("لغى طلب");
    case "order.deposit_confirmed":
      return tr("أكد وصول عربون طلب");
    case "expense.created":
      return tr("سجّل مصروف");
    case "expense.updated":
      return tr("عدّل مصروف");
    case "expense.deleted":
      return tr("مسح مصروف");
    default:
      return action;
  }
}

/** Where a log row's subject lives in the dashboard, when it has a page. */
export function activityHref(resourceType: string, resourceId: string | null): string | null {
  if (!resourceId) return null;
  switch (resourceType) {
    case "member":
      return `/team/${resourceId}`;
    case "transfer":
      return `/inventory/transfers/${resourceId}`;
    case "product":
      return `/products/${resourceId}/edit`;
    case "order":
      return `/orders/${resourceId}`;
    case "branch":
      return "/inventory/branches";
    default:
      return null;
  }
}
