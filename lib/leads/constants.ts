/**
 * Lead Management labels and fixed lists (pure, no I/O). The admin panel and
 * the Sales dashboard are Arabic-only, like the rest of /admin and /sales.
 */
import type {
  LeadActivityType,
  LeadBusinessSize,
  LeadDuplicateMode,
  LeadFollowUpStatus,
  LeadImportRowStatus,
  LeadImportStatus,
  LeadLinkSource,
  LeadPriority,
  LeadSource,
  LeadStatus,
} from "@prisma/client";
import type { PillTone } from "@/components/saas-page";
import { EGYPT_GOVERNORATES } from "@/constants/egypt-governorates";
import { tr } from "@/lib/i18n/dashboard";

type Meta = { label: string; tone: PillTone };

/** Pipeline order — the Kanban's columns, left to right in reading order. */
export const LEAD_STATUSES: LeadStatus[] = [
  "NEW",
  "ASSIGNED",
  "CONTACTED",
  "INTERESTED",
  "DEMO_SCHEDULED",
  "NEGOTIATION",
  "CONVERTED",
  "LOST",
];

/** Still being worked (not won, not lost). */
export const OPEN_STATUSES: LeadStatus[] = ["NEW", "ASSIGNED", "CONTACTED", "INTERESTED", "DEMO_SCHEDULED", "NEGOTIATION"];

export const STATUS_META: Record<LeadStatus, Meta & { hint: string }> = {
  NEW: { get label() { return tr("جديد"); }, tone: "neutral", get hint() { return tr("لسه محدش استلمه"); } },
  ASSIGNED: { get label() { return tr("متسند لمندوب"); }, tone: "info", get hint() { return tr("عند مندوب ولسه متكلمش معاه"); } },
  CONTACTED: { get label() { return tr("اتواصلنا"); }, tone: "info", get hint() { return tr("أول تواصل حصل"); } },
  INTERESTED: { get label() { return tr("مهتم"); }, tone: "accent", get hint() { return tr("عايز يعرف أكتر"); } },
  DEMO_SCHEDULED: { get label() { return tr("ديمو متحدد"); }, tone: "accent", get hint() { return tr("في ميعاد عرض للمنصة"); } },
  NEGOTIATION: { get label() { return tr("تفاوض"); }, tone: "warning", get hint() { return tr("بيتكلم في السعر والباقة"); } },
  CONVERTED: { get label() { return tr("اتحوّل لعميل"); }, tone: "success", get hint() { return tr("فتح متجر ودفع اشتراك"); } },
  LOST: { get label() { return tr("خسرناه"); }, tone: "danger", get hint() { return tr("مش هيكمل — بسبب"); } },
};

export const PRIORITIES: LeadPriority[] = ["HOT", "HIGH", "MEDIUM", "LOW"];

export const PRIORITY_META: Record<LeadPriority, Meta> = {
  HOT: { get label() { return tr("ساخن"); }, tone: "danger" },
  HIGH: { get label() { return tr("عالي"); }, tone: "warning" },
  MEDIUM: { get label() { return tr("متوسط"); }, tone: "info" },
  LOW: { get label() { return tr("منخفض"); }, tone: "neutral" },
};

export const LEAD_SOURCES: LeadSource[] = [
  "INSTAGRAM",
  "FACEBOOK",
  "TIKTOK",
  "GOOGLE_MAPS",
  "WEBSITE",
  "REFERRAL",
  "EVENT",
  "COLD_OUTREACH",
  "WALK_IN",
  "OTHER",
];

export const SOURCE_LABELS: Record<LeadSource, string> = {
  get INSTAGRAM() { return tr("إنستجرام"); },
  get FACEBOOK() { return tr("فيسبوك"); },
  get TIKTOK() { return tr("تيك توك"); },
  get GOOGLE_MAPS() { return tr("خرائط جوجل"); },
  get WEBSITE() { return tr("موقع كاشو"); },
  get REFERRAL() { return tr("ترشيح"); },
  get EVENT() { return tr("معرض / إيفنت"); },
  get COLD_OUTREACH() { return tr("تواصل مباشر"); },
  get WALK_IN() { return tr("زيارة ميدانية"); },
  get OTHER() { return tr("مصدر تاني"); },
};

export const BUSINESS_SIZES: LeadBusinessSize[] = ["STARTING", "SMALL", "MEDIUM", "LARGE"];

export const SIZE_LABELS: Record<LeadBusinessSize, string> = {
  get STARTING() { return tr("لسه بادئ / أونلاين بس"); },
  get SMALL() { return tr("محل واحد"); },
  get MEDIUM() { return tr("نشاط ثابت (فريق أو فرعين)"); },
  get LARGE() { return tr("سلسلة / براند كبير"); },
};

/** Same list merchants pick from at signup (register form), so leads and accounts speak the same categories. */
// i18n-ignore: suggestions for a free-text field (Lead.category), stored and shown as typed in either language.
export const BUSINESS_CATEGORIES = [
  "ملابس وأزياء",
  "إلكترونيات وتقنية",
  "أغذية ومشروبات",
  "صحة وجمال",
  "صيدلية",
  "منزل وديكور",
  "رياضة ولياقة",
  "كتب وتعليم",
  "مجوهرات وإكسسوارات",
  "حرف يدوية",
  "خدمات رقمية",
  "أطفال وألعاب",
  "سيارات وقطع غيار",
  "أخرى",
] as const;

export const CITIES = EGYPT_GOVERNORATES.map((g) => g.name);

/** Predefined reasons for LOST; "OTHER" needs a note. */
export const LOST_REASONS = {
  get PRICE() { return tr("السعر غالي عليه"); },
  get COMPETITOR() { return tr("اختار منصة تانية"); },
  get NOT_READY() { return tr("مش جاهز دلوقتي"); },
  get NO_NEED() { return tr("مش محتاج متجر أونلاين"); },
  get NO_RESPONSE() { return tr("مبيردش خالص"); },
  get WRONG_CONTACT() { return tr("الرقم أو البيانات غلط"); },
  get CLOSED_BUSINESS() { return tr("النشاط اتقفل"); },
  get OTHER() { return tr("سبب تاني"); },
} as const;
export type LostReason = keyof typeof LOST_REASONS;
export const LOST_REASON_KEYS = Object.keys(LOST_REASONS) as LostReason[];

export const lostReasonLabel = (key: string | null | undefined, note?: string | null) =>
  key === "OTHER" ? note?.trim() || LOST_REASONS.OTHER : key && key in LOST_REASONS ? LOST_REASONS[key as LostReason] : (note ?? "—");

/** Interactions a rep (or admin) logs by hand. `reached` is asked for the first three. */
export const INTERACTION_TYPES = ["CALL", "WHATSAPP", "EMAIL", "MEETING", "DEMO", "NOTE"] as const satisfies readonly LeadActivityType[];
export type InteractionType = (typeof INTERACTION_TYPES)[number];
export const REACHABLE_INTERACTIONS: InteractionType[] = ["CALL", "WHATSAPP", "EMAIL"];

export const ACTIVITY_LABELS: Record<LeadActivityType, string> = {
  get CREATED() { return tr("اتضاف الليد"); },
  get IMPORTED() { return tr("اتضاف من ملف"); },
  get UPDATED() { return tr("اتعدلت البيانات"); },
  get ASSIGNED() { return tr("اتسند لمندوب"); },
  get REASSIGNED() { return tr("اتنقل لمندوب تاني"); },
  get UNASSIGNED() { return tr("اتشال من المندوب"); },
  get STATUS_CHANGED() { return tr("الحالة اتغيرت"); },
  get PRIORITY_CHANGED() { return tr("الأولوية اتغيرت"); },
  get CALL() { return tr("مكالمة"); },
  get WHATSAPP() { return tr("واتساب"); },
  get EMAIL() { return tr("إيميل"); },
  get MEETING() { return tr("مقابلة"); },
  get DEMO() { return tr("ديمو"); },
  get NOTE() { return tr("ملاحظة"); },
  get FOLLOW_UP_SCHEDULED() { return tr("متابعة اتحددت"); },
  get FOLLOW_UP_COMPLETED() { return tr("متابعة خلصت"); },
  get FOLLOW_UP_RESCHEDULED() { return tr("متابعة اتأجلت"); },
  get FOLLOW_UP_CANCELED() { return tr("متابعة اتلغت"); },
  get LINKED() { return tr("اترابط بحساب كاشو"); },
  get UNLINKED() { return tr("اتفك الربط بحساب كاشو"); },
  get CONVERTED() { return tr("اتحوّل لعميل"); },
  get LOST() { return tr("خسرناه"); },
  get REOPENED() { return tr("اتفتح تاني"); },
  get ARCHIVED() { return tr("اتأرشف"); },
  get RESTORED() { return tr("رجع من الأرشيف"); },
  get DELETED() { return tr("اتمسح"); },
};

export const FOLLOW_UP_STATUS_META: Record<LeadFollowUpStatus, Meta> = {
  PENDING: { get label() { return tr("مستنية"); }, tone: "info" },
  DONE: { get label() { return tr("خلصت"); }, tone: "success" },
  CANCELED: { get label() { return tr("اتلغت"); }, tone: "neutral" },
};

export const LINK_SOURCE_LABELS: Record<LeadLinkSource, string> = {
  get AUTO_EMAIL() { return tr("تلقائي — الإيميل المتأكد منه"); },
  get AUTO_PHONE() { return tr("تلقائي — رقم التسجيل"); },
  get ADMIN() { return tr("يدوي — من الإدارة"); },
};

export const IMPORT_STATUS_META: Record<LeadImportStatus, Meta> = {
  DRAFT: { get label() { return tr("بيترفع"); }, tone: "neutral" },
  READY: { get label() { return tr("مستني التأكيد"); }, tone: "warning" },
  RUNNING: { get label() { return tr("شغال"); }, tone: "info" },
  COMPLETED: { get label() { return tr("خلص"); }, tone: "success" },
  CANCELED: { get label() { return tr("اتلغى"); }, tone: "neutral" },
};

export const IMPORT_ROW_META: Record<LeadImportRowStatus, Meta> = {
  VALID: { get label() { return tr("سليم"); }, tone: "info" },
  INVALID: { get label() { return tr("فيه غلط"); }, tone: "danger" },
  DUPLICATE_FILE: { get label() { return tr("متكرر في الملف"); }, tone: "warning" },
  DUPLICATE_EXISTING: { get label() { return tr("موجود قبل كده"); }, tone: "warning" },
  IMPORTED: { get label() { return tr("اتضاف"); }, tone: "success" },
  UPDATED: { get label() { return tr("كمّلنا بياناته"); }, tone: "success" },
  SKIPPED: { get label() { return tr("اتساب"); }, tone: "neutral" },
  FAILED: { get label() { return tr("فشل"); }, tone: "danger" },
};

export const DUPLICATE_MODE_LABELS: Record<LeadDuplicateMode, { label: string; hint: string }> = {
  SKIP: { get label() { return tr("سيب المكرر"); }, get hint() { return tr("الليدز الموجودة قبل كده متتلمسش — يتضاف الجديد السليم بس."); } },
  FILL_BLANKS: {
    get label() { return tr("كمّل بيانات الموجود"); },
    get hint() { return tr("الليد الموجود ياخد من الملف الخانات اللي فاضية عنده بس. عمره ما يكتب فوق بيانات موجودة."); },
  },
};

export const ACTOR_ROLE_LABELS: Record<string, string> = { get ADMIN() { return tr("الإدارة"); }, get SALES() { return tr("مندوب"); }, get SYSTEM() { return tr("النظام"); } };
