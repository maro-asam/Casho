"use server";

import { STAFF_LOCKED_MESSAGE, staffAccountLocked } from "@/lib/team/account-access";
import { getEntryPlan } from "@/lib/billing/renewal";
import { SubscriptionStatus } from "@prisma/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { createUserSession } from "@/lib/auth/session";
import { TrackStoreRegistrationAction } from "@/actions/tracking/tracking.actions";
import { recordLogin, recordSignup } from "@/lib/analytics/server-events";
import {
  PENDING_GOOGLE_COOKIE,
  pendingGoogleCookieDelete,
  verifyPendingGoogleAuth,
} from "@/lib/auth/pending-google-auth";
import { normalizeStoreSlug } from "@/lib/store/slug";
import { getFreeTrialEndDate } from "@/lib/subscriptions";
import { getDefaultTrialPlanId } from "@/lib/entitlements";
import { getFieldErrors } from "@/lib/zod";
import { z } from "zod";
import type { ActionState } from "./auth.types";
import { generateReferralCode } from "@/lib/referral";
import { SIGNUP_REF_COOKIE, createSignupAttribution, readSignupFormReferral } from "@/lib/sales/attribution";
import { queueSignupNotice } from "@/lib/sales/notify";
import { signupRefCookieDelete } from "@/lib/sales/ref-cookie";
import { isSignupPhoneTaken } from "@/lib/auth/signup-phone";
import { egyptianPhoneSchema } from "@/validations/auth.schema";

const completeGoogleSchema = z.object({
  storeName: z.string().trim().min(2, "اسم المتجر قصير جداً").max(60, "اسم المتجر طويل جداً"),
  country: z.string().min(1, "اختر البلد"),
  businessType: z.string().min(1, "اختر نوع النشاط"),
  // Google gives no phone: asked here, required like the email signup.
  phoneNumber: egyptianPhoneSchema,
});

export type CompleteGoogleState = ActionState<{
  storeName?: string;
  country?: string;
  businessType?: string;
  phoneNumber?: string;
  refCode?: string;
}>;

async function getAvailableSlug(tx: typeof prisma, baseSlug: string) {
  const existing = await tx.store.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  if (!existing) return baseSlug;
  for (let i = 0; i < 10; i++) {
    const candidate = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    const c = await tx.store.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!c) return candidate;
  }
  return `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function RegisterGoogleAction(
  _prevState: CompleteGoogleState | null,
  formData: FormData,
): Promise<CompleteGoogleState> {
  const cookieStore = await cookies();
  const pendingToken = cookieStore.get(PENDING_GOOGLE_COOKIE)?.value;

  const googleData = pendingToken ? verifyPendingGoogleAuth(pendingToken) : null;
  // Nothing on this form can fix it — back to the Google button, with the reason.
  if (!googleData) redirect("/login?error=google_expired");

  const rawData = {
    storeName: formData.get("storeName")?.toString() ?? "",
    country: formData.get("country")?.toString() ?? "",
    businessType: formData.get("businessType")?.toString() ?? "",
    phoneNumber: formData.get("phoneNumber")?.toString() ?? "",
  };

  const parsed = completeGoogleSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: "يرجى مراجعة البيانات", fieldErrors: getFieldErrors(parsed.error) };
  }

  const { storeName, country, businessType, phoneNumber } = parsed.data;

  try {
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ googleId: googleData.googleId }, { email: googleData.email }] },
      select: { id: true, googleId: true },
    });

    if (existingUser) {
      // Only an account already linked to this Google identity logs in here.
      // An email/password account with this address must go through the
      // Google sign-in callback, which links it safely.
      if (existingUser.googleId !== googleData.googleId) {
        return { error: "الإيميل ده عليه حساب بالفعل. سجّل دخول بجوجل من صفحة تسجيل الدخول." };
      }
      if (await staffAccountLocked(existingUser.id)) return { error: STAFF_LOCKED_MESSAGE };
      cookieStore.delete(pendingGoogleCookieDelete());
      await createUserSession(existingUser.id);
      await recordLogin({ userId: existingUser.id, method: "google" });
      return { success: true, message: "تم تسجيل الدخول" };
    }

    if (await isSignupPhoneTaken(googleData.email, phoneNumber)) {
      return { error: "رقم الموبايل مستخدم بالفعل", fieldErrors: { phoneNumber: "هذا الرقم مستخدم بالفعل" } };
    }

    // Resolve referrer (merchant referral or sales rep) — validated server-side.
    // The cookie carried the code across the Google round trip; the form's field wins.
    const ref = await readSignupFormReferral(formData, cookieStore.get(SIGNUP_REF_COOKIE)?.value);
    if (!ref.ok) return { error: ref.error, fieldErrors: { refCode: ref.error } };
    const { referral } = ref;
    const referredById = referral?.referrerUserId ?? null;

    const baseSlug = normalizeStoreSlug(storeName);
    if (!baseSlug) {
      return { error: "اسم المتجر غير صالح", fieldErrors: { storeName: "اكتب اسم متجر صالح" } };
    }

    const now = new Date();
    const trialEndsAt = getFreeTrialEndDate(now);
    const trialPlanId = await getDefaultTrialPlanId();
    // Trial runs on Platinum; afterwards a store that never picked a plan pays the entry plan.
    const entryPlan = await getEntryPlan();

    const created = await prisma.$transaction(async (tx) => {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const slug = await getAvailableSlug(tx, baseSlug);
      const user = await tx.user.create({
        data: {
          email: googleData.email,
          name: googleData.name || null,
          googleId: googleData.googleId,
          // Google only hands out verified emails (checked in the callback).
          emailVerified: true,
          phone_number: phoneNumber,
          country,
          businessType,
          referralCode: generateReferralCode(),
          referredById: referredById || null,
          stores: {
            create: {
              name: storeName.trim(),
              slug,
              subscriptionStatus: SubscriptionStatus.ACTIVE,
              subscriptionEndsAt: trialEndsAt,
              trialStartDate: now,
              trialEndDate: trialEndsAt,
              onboardingCompleted: false,
              balance: 0,
              autoRenew: true,
              planSelected: false,
              planId: trialPlanId,
              ...(entryPlan && { monthlyPrice: entryPlan.monthlyPrice }),
            },
          },
        },
        select: { id: true, stores: { select: { id: true, slug: true, name: true }, take: 1 } },
      });
      await createSignupAttribution(tx, { customerUserId: user.id, referral, signedUpAt: now });
      return user;
    });

    cookieStore.delete(pendingGoogleCookieDelete());
    cookieStore.delete(signupRefCookieDelete());
    if (referral?.salesRepId) queueSignupNotice(created.id);
    await createUserSession(created.id);
    const createdStore = created.stores[0];
    await recordSignup({ userId: created.id, storeId: createdStore?.id ?? null, method: "google" });

    // Meta's CompleteRegistration / Lead, same as the email signup.
    if (createdStore) {
      await TrackStoreRegistrationAction({
        storeId: createdStore.id,
        storeSlug: createdStore.slug,
        storeName: createdStore.name,
        userEmail: googleData.email,
        userPhone: phoneNumber,
        userName: createdStore.name,
      });
    }

    return { success: true, message: "تم إنشاء الحساب بنجاح" };
  } catch (err: unknown) {
    console.error("RegisterGoogleAction error:", err);
    return { error: "حدث خطأ أثناء إنشاء الحساب، حاول مرة أخرى" };
  }
}
