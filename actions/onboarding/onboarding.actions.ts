"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { getThemePreset, isPresetOpenTo, isThemePresetId, type ThemePresetId } from "@/constants/store-themes";
import { mutateAppearance } from "@/lib/studio/mutate";
import { clearDemoData, seedDemoData } from "@/lib/demo-data/seed";
import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { readMainVisit, recordServerEvent } from "@/lib/analytics/server-events";
import { priceForCycle } from "@/lib/billing/plan-quote";
import { SIGNUP_PLAN_COOKIE, signupPlanCookieDelete, signupPlanCookieOptions, signupPlanValue } from "@/lib/onboarding/plan-cookie";

const handle = z.string().trim().max(255).optional().default("");

const onboardingSchema = z.object({
  themeId: z.string().refine((id) => isThemePresetId(id) && isPresetOpenTo(id), "الثيم غير صالح"),
  logo: z
    .string()
    .trim()
    .max(1000)
    .refine((v) => !v || /^https:\/\//.test(v), "اللوجو غير صالح")
    .optional()
    .default(""),
  storeLanguage: z.enum(["ar", "en"]),
  whatsappNumber: z
    .string()
    .trim()
    .refine((v) => !v || /^\+?\d{8,15}$/.test(v.replace(/[\s-]/g, "")), "رقم الواتساب مش صحيح")
    .optional()
    .default(""),
  instagram: handle,
  facebook: handle,
  tiktok: handle,
  cashOnDelivery: z.boolean(),
  vodafoneCash: z
    .string()
    .trim()
    .refine((v) => !v || /^01[0125]\d{8}$/.test(v.replace(/\s/g, "")), "رقم فودافون كاش لازم يكون ١١ رقم")
    .optional()
    .default(""),
  instapay: z.string().trim().max(100, "عنوان InstaPay طويل أوي").optional().default(""),
  /** EGP, 0 = free shipping. */
  shippingPrice: z.number().int().min(0).max(100000),
  start: z.enum(["demo", "empty", "import"]),
  /** What they'll pay for after the trial. The price is never taken from here. Null only when no plan is on sale. */
  planId: z.string().min(1, "اختار باقتك الأول").max(64).nullable(),
  billingCycle: z.enum(["MONTHLY", "YEARLY"]),
});

export type OnboardingInput = z.input<typeof onboardingSchema>;

export type CompleteOnboardingResult =
  | { success: true; storeUrl: string; seeded: { products: number; orders: number } | null }
  | { success: false; message: string };

/** Leaving the plan step: kept in a cookie only, because `planSelected` would mark the whole setup as done. */
export async function RememberPlanChoiceAction(slug: string, cycle: "MONTHLY" | "YEARLY"): Promise<void> {
  await requireUserId();
  const value = signupPlanValue(slug, cycle);
  if (value) (await cookies()).set(SIGNUP_PLAN_COOKIE, value, signupPlanCookieOptions());
}

export async function CompleteOnboardingAction(input: OnboardingInput): Promise<CompleteOnboardingResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات" };
  const data = parsed.data;
  const themeId = data.themeId as ThemePresetId;

  try {
    const userId = await requireUserId();
    const store = await prisma.store.findFirst({
      where: { userId },
      select: {
        id: true,
        slug: true,
        onboardingCompleted: true,
        user: { select: { businessType: true, signupNeed: true } },
        storePaymentSettings: { select: { manualPaymentDetails: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    if (!store) return { success: false, message: "لم يتم العثور على المتجر" };

    const storeUrl = buildStoreUrl(store.slug);
    if (store.onboardingCompleted) return { success: true, storeUrl, seeded: null };

    // Checked before anything is written: only a plan that's on sale can be chosen.
    const plan = data.planId
      ? await prisma.plan.findFirst({ where: { id: data.planId, isActive: true }, select: { id: true, key: true, monthlyPrice: true, yearlyPrice: true } })
      : null;
    if (!plan && (data.planId || (await prisma.plan.count({ where: { isActive: true } })) > 0)) {
      return { success: false, message: "الباقة دي مش متاحة دلوقتي. ارجع لخطوة الباقات واختار باقة تانية." };
    }

    // Look: theme preset + logo + language, through the same path the Studio uses.
    await mutateAppearance(store.id, (a) => ({
      ...a,
      themeConfig: { presetId: themeId, ...(a.themeConfig.sectionContent ? { sectionContent: a.themeConfig.sectionContent } : {}) },
      navbarVariant: getThemePreset(themeId).layout.navbar,
      logo: data.logo || a.logo,
      storeLanguage: data.storeLanguage,
    }));

    // Contact + shipping.
    const contact = {
      whatsappNumber: data.whatsappNumber.replace(/[\s-]/g, "") || null,
      instagram: data.instagram || null,
      facebook: data.facebook || null,
      tiktok: data.tiktok || null,
      shippingPrice: data.shippingPrice,
    };
    await prisma.storeSettings.update({ where: { storeId: store.id }, data: contact });

    // Payments — same shape the payment-methods page writes.
    const vodafone = data.vodafoneCash.replace(/\s/g, "");
    const enabled = [
      ...(data.cashOnDelivery ? ["cash_on_delivery"] : []),
      ...(vodafone ? ["vodafone_cash"] : []),
      ...(data.instapay ? ["instapay"] : []),
    ];
    if (!enabled.length) enabled.push("cash_on_delivery");
    const previous = (store.storePaymentSettings?.manualPaymentDetails ?? {}) as Record<string, string>;
    const details = { ...previous, ...(vodafone && { vodafone_cash: vodafone }), ...(data.instapay && { instapay: data.instapay }) };
    const payments = {
      enabledPaymentMethods: enabled,
      manualPaymentDetails: details,
      cashOnDeliveryEnabled: enabled.includes("cash_on_delivery"),
      vodafoneCashEnabled: Boolean(vodafone),
      vodafoneCashNumber: vodafone || null,
      instapayEnabled: Boolean(data.instapay),
      instapayAddress: data.instapay || null,
    };
    await prisma.$transaction([
      prisma.store.update({ where: { id: store.id }, data: { paymentMethods: enabled } }),
      prisma.storePaymentSettings.upsert({
        where: { storeId: store.id },
        update: payments,
        create: { storeId: store.id, ...payments },
      }),
    ]);

    // Sample catalog before the store is marked done, so a failure can be retried.
    const seeded = data.start === "demo" ? await seedDemoData(store.id, store.user.businessType) : null;

    // Setup done and the plan chosen, in one write. Nothing is charged and no date moves.
    const chosen = await prisma.$transaction(async (tx) => {
      const done = { businessCategory: store.user.businessType || undefined, onboardingCompleted: true };
      if (plan) {
        const price = priceForCycle(plan, data.billingCycle);
        const before = await tx.store.findUniqueOrThrow({ where: { id: store.id }, select: { planId: true, billingCycle: true, monthlyPrice: true } });
        // Only while nothing was chosen: a store that already picked (or paid for) a plan changes it
        // on the change-plan page, where the difference is charged.
        const res = await tx.store.updateMany({
          where: { id: store.id, onboardingCompleted: false, planSelected: false },
          data: { ...done, planId: plan.id, planName: plan.key, billingCycle: data.billingCycle, monthlyPrice: price, planSelected: true },
        });
        if (res.count === 1) {
          await tx.planAuditLog.create({
            data: {
              actorUserId: userId,
              storeId: store.id,
              planId: plan.id,
              action: "subscription_selected",
              before: { planId: before.planId, billingCycle: before.billingCycle, price: before.monthlyPrice },
              after: { planId: plan.id, billingCycle: data.billingCycle, price, charge: 0, mode: "onboarding" },
            },
          });
          return true;
        }
      }
      await tx.store.update({ where: { id: store.id }, data: done });
      return false;
    });
    (await cookies()).delete(signupPlanCookieDelete());

    if (plan && chosen) {
      // Analytics Center funnel: the store picked its plan (first selection only).
      await recordServerEvent({
        name: "subscription_selected",
        scope: "APP",
        dedupeKey: `subscription_selected_${store.id}`,
        refId: store.id,
        props: { via: "onboarding", plan: plan.key, cycle: data.billingCycle, need: store.user.signupNeed ?? "none" },
        visit: await readMainVisit(),
      });
    }

    return { success: true, storeUrl, seeded: seeded && { products: seeded.products, orders: seeded.orders } };
  } catch (error) {
    console.error("CompleteOnboardingAction error:", error);
    return { success: false, message: "حدث خطأ أثناء إكمال الإعداد، حاول مرة أخرى" };
  }
}

export async function ClearDemoDataAction(): Promise<{ success: boolean; message: string }> {
  try {
    const userId = await requireUserId();
    const store = await prisma.store.findFirst({
      where: { userId },
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    if (!store) return { success: false, message: "لم يتم العثور على المتجر" };

    const result = await clearDemoData(store.id);
    revalidatePath("/", "layout");
    return {
      success: true,
      message: result.kept
        ? `اتمسحت البيانات التجريبية — ${result.kept} منتج اتخفى بدل ما يتمسح لأنه مستخدم في طلبات حقيقية`
        : "اتمسحت البيانات التجريبية، متجرك فاضي ومستني منتجاتك",
    };
  } catch (error) {
    console.error("ClearDemoDataAction error:", error);
    return { success: false, message: "مقدرناش نمسح البيانات التجريبية، جرّب تاني" };
  }
}
