"use server";

import { getEntryPlan } from "@/lib/billing/renewal";
import { SubscriptionStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { RegisterState } from "./auth.types";
import { registerSchema } from "@/validations/auth.schema";
import { getFieldErrors } from "@/lib/zod";
import { normalizeStoreSlug } from "@/lib/store/slug";
import { createUserSession } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { TrackStoreRegistrationAction } from "@/actions/tracking/tracking.actions";
import { recordSignup } from "@/lib/analytics/server-events";
import { getFreeTrialEndDate } from "@/lib/subscriptions";
import { generateReferralCode } from "@/lib/referral";
import { cookies, headers } from "next/headers";
import { logSecurityEvent } from "@/lib/auth/security-log";
import { isHoneypotFilled, signupAllowedFrom } from "@/lib/auth/signup-guard";
import { SIGNUP_REF_COOKIE, createSignupAttribution, readSignupFormReferral } from "@/lib/sales/attribution";
import { queueSignupNotice } from "@/lib/sales/notify";
import { signupRefCookieDelete } from "@/lib/sales/ref-cookie";
import { getDefaultTrialPlanId } from "@/lib/entitlements";
import { sendVerificationCode } from "@/lib/auth/email-verification";
import { isMailConfigured } from "@/lib/mail";
import { isSignupPhoneTaken } from "@/lib/auth/signup-phone";

async function getAvailableSlug(tx: typeof prisma, baseSlug: string) {
  const existingStore = await tx.store.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });

  if (!existingStore) {
    return baseSlug;
  }

  for (let i = 0; i < 10; i++) {
    const random = Math.random().toString(36).slice(2, 6);
    const candidate = `${baseSlug}-${random}`;

    const candidateExists = await tx.store.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!candidateExists) {
      return candidate;
    }
  }

  return `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function RegisterAction(
  _prevState: RegisterState | null,
  formData: FormData,
): Promise<RegisterState> {
  const cookieStore = await cookies();

  const rawData = {
    storeName: formData.get("storeName")?.toString() ?? "",
    name: formData.get("name")?.toString() ?? "",
    country: formData.get("country")?.toString() ?? "",
    businessType: formData.get("businessType")?.toString() ?? "",
    signupNeed: formData.get("signupNeed")?.toString() ?? "",
    currentPlatform: formData.get("currentPlatform")?.toString() ?? "",
    email: formData.get("email")?.toString() ?? "",
    phoneNumber: formData.get("phoneNumber")?.toString() ?? "",
    password: formData.get("password")?.toString() ?? "",
    confirmPassword: formData.get("confirmPassword")?.toString() ?? "",
  };

  // Bots: a filled hidden field, or too many accounts from one IP.
  const h = await headers();
  const ipAddress = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || null;
  if (isHoneypotFilled(formData)) {
    logSecurityEvent({ event: "SIGNUP_BLOCKED", ipAddress, metadata: { reason: "honeypot" } });
    return { error: "حصلت مشكلة، حاول تاني" };
  }
  if (!(await signupAllowedFrom(ipAddress))) {
    logSecurityEvent({ event: "SIGNUP_BLOCKED", ipAddress, metadata: { reason: "ip_limit" } });
    return { error: "اتعمل حسابات كتير من نفس الشبكة. حاول تاني بعد ساعة، أو كلّمنا لو محتاج مساعدة." };
  }

  const parsed = registerSchema.safeParse(rawData);

  if (!parsed.success) {
    return {
      error: "يرجى مراجعة البيانات",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const { storeName, name, country, businessType, signupNeed, currentPlatform, email, phoneNumber, password } = parsed.data;

  try {
    const emailTaken = await prisma.user.findUnique({ where: { email }, select: { id: true } });

    if (emailTaken) {
      return {
        error: "البريد الإلكتروني مستخدم بالفعل",
        fieldErrors: {
          email: "هذا البريد مستخدم بالفعل",
        },
      };
    }

    if (await isSignupPhoneTaken(email, phoneNumber)) {
      return {
        error: "رقم الموبايل مستخدم بالفعل",
        fieldErrors: {
          phoneNumber: "هذا الرقم مستخدم بالفعل",
        },
      };
    }

    const baseSlug = normalizeStoreSlug(storeName);

    if (!baseSlug) {
      return {
        error: "اسم المتجر غير صالح",
        fieldErrors: {
          storeName: "اكتب اسم متجر صالح",
        },
      };
    }

    // Resolve referrer (merchant referral or sales rep) — validated server-side
    const ref = await readSignupFormReferral(formData, cookieStore.get(SIGNUP_REF_COOKIE)?.value);
    if (!ref.ok) return { error: ref.error, fieldErrors: { refCode: ref.error } };
    const { referral } = ref;
    const referredById = referral?.referrerUserId ?? null;

    const hashedPassword = await hashPassword(password);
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
          email,
          password: hashedPassword,
          passwordAlgo: "argon2id",
          phone_number: phoneNumber,
          name: name || null,
          country: country || null,
          businessType: businessType || null,
          signupNeed,
          currentPlatform,
          referralCode: generateReferralCode(),
          referredById: referredById || null,
          // Locked until the emailed code is entered — unless email can't be
          // sent at all (no SMTP configured), which must never trap a signup.
          mustVerifyEmail: isMailConfigured(),
          stores: {
            create: {
              name: storeName.trim(),
              slug,

              subscriptionStatus: SubscriptionStatus.ACTIVE,
              subscriptionEndsAt: trialEndsAt,
              gracePeriodEndsAt: null,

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
        select: {
          id: true,
          email: true,
          phone_number: true,
          stores: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
            take: 1,
          },
        },
      });

      await createSignupAttribution(tx, { customerUserId: user.id, referral, signedUpAt: now });

      return user;
    });

    cookieStore.delete(signupRefCookieDelete());
    if (referral?.salesRepId) queueSignupNotice(created.id);
    await createUserSession(created.id);
    logSecurityEvent({ event: "SIGNUP_CREATED", userId: created.id, ipAddress });

    // A failed send is fine: the verify page offers "send again".
    await sendVerificationCode(created.id).catch((error) => console.error("[register] verification code", error));

    const createdStore = created.stores[0];
    // Analytics Center: tie this visit to the new account (verified signup + store).
    await recordSignup({ userId: created.id, storeId: createdStore?.id ?? null, method: "email" });

    if (createdStore) {
      await TrackStoreRegistrationAction({
        storeId: createdStore.id,
        storeSlug: createdStore.slug,
        storeName: createdStore.name,
        userEmail: created.email,
        userPhone: created.phone_number,
        userName: storeName.trim(),
      });
    }

    return {
      success: true,
      message: "تم إنشاء الحساب والمتجر بنجاح، لديك 3 أيام تجريبية مجانية",
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error("RegisterAction error:", error);

    const message = typeof error?.message === "string" ? error.message : "";

    if (
      message.includes("Unique constraint failed") ||
      message.includes("Unique constraint")
    ) {
      return {
        error: "البيانات مستخدمة بالفعل، جرّب بريد أو رقم موبايل مختلف",
      };
    }

    if (
      error?.code === "ETIMEDOUT" ||
      message.includes("ETIMEDOUT") ||
      message.includes("Can't reach database server") ||
      message.includes("timeout")
    ) {
      return {
        error: "تعذر الاتصال بقاعدة البيانات حاليًا، حاول مرة أخرى بعد لحظات",
      };
    }

    return {
      error: "حدث خطأ أثناء إنشاء الحساب، حاول مرة أخرى",
    };
  }
}