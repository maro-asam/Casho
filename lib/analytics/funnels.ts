/**
 * Funnel definitions. A step is a page view, an event (optionally with one
 * property match), or a verified business fact read from Casho's own records
 * — an account, a store, a plan, a payment request, a ledger credit, an
 * order — never from a browser event that merely claims it.
 */
import { z } from "zod";
import { EVENT_NAME_PATTERN, PROP_KEY_PATTERN } from "./constants";
import { tr } from "@/lib/i18n/dashboard";

export const VERIFIED_STEPS = {
  signup: { get label() { return tr("سجّل حساب"); }, get source() { return tr("حساب اتعمل في جدول المستخدمين"); } },
  store_created: { get label() { return tr("اتعمل له متجر"); }, get source() { return tr("متجر اتسجل في جدول المتاجر"); } },
  plan_selected: { get label() { return tr("اختار باقة"); }, get source() { return tr("المتجر عليه باقة مختارة (planSelected)"); } },
  payment_initiated: { get label() { return tr("بدأ دفع"); }, get source() { return tr("طلب شحن رصيد اتعمل (أونلاين أو تحويل)"); } },
  payment_completed: { get label() { return tr("دفع بنجاح"); }, get source() { return tr("شحن رصيد اتقيد في دفتر الرصيد"); } },
  paid_subscription: { get label() { return tr("اشتراك مدفوع"); }, get source() { return tr("خصم اشتراك اتقيد في دفتر الرصيد"); } },
  order_placed: { get label() { return tr("عمل طلب في المتجر"); }, get source() { return tr("طلب موجود ومش ملغي"); } },
} as const;
export type VerifiedStep = keyof typeof VERIFIED_STEPS;

export type FunnelStep =
  | { type: "page"; value: string; label: string }
  | { type: "event"; value: string; propKey?: string; propValue?: string; label: string }
  | { type: "verified"; value: VerifiedStep; label: string };

export type FunnelScope = "MARKETING" | "APP" | "STOREFRONT";

export type FunnelDefinition = {
  id: string;
  name: string;
  description: string | null;
  scope: FunnelScope;
  steps: FunnelStep[];
  windowDays: number;
  builtIn: boolean;
};

/** The Casho acquisition funnel (built in, not editable). */
export const CASHO_FUNNEL: FunnelDefinition = {
  id: "casho-acquisition",
  get name() { return tr("رحلة الاشتراك في كاشو"); },
  get description() { return tr("من أول زيارة لموقع كاشو لحد أول دفعة مؤكدة."); },
  scope: "MARKETING",
  windowDays: 30,
  builtIn: true,
  steps: [
    { type: "page", value: "*", get label() { return tr("زار موقع كاشو"); } },
    { type: "event", value: "cta_clicked", propKey: "cta", propValue: "signup", get label() { return tr("ضغط زرار التسجيل"); } },
    { type: "page", value: "/register*", get label() { return tr("فتح صفحة التسجيل"); } },
    { type: "verified", value: "signup", get label() { return tr("خلّص التسجيل"); } },
    { type: "verified", value: "store_created", get label() { return tr("اتعمل له متجر"); } },
    { type: "verified", value: "plan_selected", get label() { return tr("اختار باقة"); } },
    { type: "verified", value: "payment_initiated", get label() { return tr("بدأ دفع"); } },
    { type: "verified", value: "payment_completed", get label() { return tr("دفع بنجاح"); } },
  ],
};

/** A storefront funnel every store has (built in). */
export const STORE_FUNNEL: FunnelDefinition = {
  id: "store-purchase",
  get name() { return tr("رحلة الشراء في المتاجر"); },
  get description() { return tr("من زيارة المتجر لحد طلب مؤكد. اختار متجر من الفلتر عشان تشوف متجر واحد."); },
  scope: "STOREFRONT",
  windowDays: 7,
  builtIn: true,
  steps: [
    { type: "page", value: "*", get label() { return tr("زار المتجر"); } },
    { type: "page", value: "/products/*", get label() { return tr("فتح صفحة منتج"); } },
    { type: "event", value: "add_to_cart", get label() { return tr("أضاف للسلة"); } },
    { type: "page", value: "/checkout*", get label() { return tr("فتح صفحة الدفع"); } },
    { type: "verified", value: "order_placed", get label() { return tr("عمل طلب"); } },
  ],
};

export const BUILT_IN_FUNNELS = [CASHO_FUNNEL, STORE_FUNNEL];

const pathValue = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "*" || v.startsWith("/"), "المسار لازم يبدأ بـ /");

export const funnelStepSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("page"), value: pathValue, label: z.string().trim().min(1).max(60) }),
  z.object({
    type: z.literal("event"),
    value: z.string().regex(EVENT_NAME_PATTERN, "اسم حدث غير صالح"),
    propKey: z.string().regex(PROP_KEY_PATTERN).optional().or(z.literal("").transform(() => undefined)),
    propValue: z.string().trim().max(120).optional(),
    label: z.string().trim().min(1).max(60),
  }),
  z.object({
    type: z.literal("verified"),
    value: z.enum(Object.keys(VERIFIED_STEPS) as [VerifiedStep, ...VerifiedStep[]]),
    label: z.string().trim().min(1).max(60),
  }),
]);

export const funnelInputSchema = z.object({
  name: z.string().trim().min(2, "اكتب اسم للـ funnel").max(80),
  description: z.string().trim().max(200).optional().nullable(),
  scope: z.enum(["MARKETING", "APP", "STOREFRONT"]),
  windowDays: z.coerce.number().int().min(1).max(90),
  steps: z.array(funnelStepSchema).min(2, "محتاج خطوتين على الأقل").max(10, "أقصى حاجة ١٠ خطوات"),
});
export type FunnelInput = z.infer<typeof funnelInputSchema>;

/** "/products/*" → SQL LIKE "/products/%"; "*" → any page; exact otherwise. */
export function pathPattern(value: string): { kind: "any" } | { kind: "prefix"; like: string } | { kind: "exact"; path: string } {
  if (value === "*") return { kind: "any" };
  if (value.endsWith("*")) {
    const base = value.slice(0, -1).replace(/[\\%_]/g, (c) => `\\${c}`);
    return { kind: "prefix", like: `${base}%` };
  }
  return { kind: "exact", path: value };
}

/** Stored JSON → steps, dropping anything that no longer validates. */
export function readSteps(raw: unknown): FunnelStep[] {
  if (!Array.isArray(raw)) return [];
  const out: FunnelStep[] = [];
  for (const item of raw) {
    const parsed = funnelStepSchema.safeParse(item);
    if (parsed.success) out.push(parsed.data as FunnelStep);
  }
  return out;
}
