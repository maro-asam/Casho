import { z } from "zod";
import { checkSignupNeed, cleanSignupNeed, signupNeedFields } from "@/lib/onboarding/signup-need";

const passwordSchema = z
  .string()
  .min(8, "كلمة المرور لازم تكون 8 أحرف على الأقل")
  .max(100, "كلمة المرور طويلة جدًا")
  .refine((p) => /\d/.test(p), "كلمة المرور لازم تحتوي على رقم واحد على الأقل");

/** Every new account gives one (email signup and Google signup alike). */
export const egyptianPhoneSchema = z
  .string()
  .trim()
  .min(1, "رقم الموبايل مطلوب")
  .regex(/^(010|011|012|015)\d{8}$/, "رقم الموبايل غير صحيح");

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "البريد الإلكتروني مطلوب")
    .email("البريد الإلكتروني غير صحيح")
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const registerSchema = z
  .object({
    storeName: z
      .string()
      .trim()
      .min(2, "اسم المتجر قصير جدًا")
      .max(60, "اسم المتجر طويل جدًا"),

    name: z
      .string()
      .trim()
      .min(2, "الاسم قصير جدًا")
      .max(100, "الاسم طويل جدًا"),

    country: z.string().trim().min(1, "البلد مطلوب"),

    businessType: z.string().trim().min(1, "نوع النشاط مطلوب"),

    ...signupNeedFields,

    email: z
      .string()
      .trim()
      .min(1, "البريد الإلكتروني مطلوب")
      .email("البريد الإلكتروني غير صحيح")
      .transform((value) => value.toLowerCase()),

    phoneNumber: egyptianPhoneSchema,

    password: passwordSchema,

    confirmPassword: z.string().min(1, "تأكيد كلمة المرور مطلوب"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "كلمتا المرور غير متطابقتين",
    path: ["confirmPassword"],
  })
  .superRefine(checkSignupNeed)
  .transform(cleanSignupNeed);

/** What Google doesn't tell us, asked after the Google button. */
export const completeGoogleSchema = z
  .object({
    storeName: z.string().trim().min(2, "اسم المتجر قصير جداً").max(60, "اسم المتجر طويل جداً"),
    country: z.string().min(1, "اختر البلد"),
    businessType: z.string().min(1, "اختر نوع النشاط"),
    ...signupNeedFields,
    // Google gives no phone: asked here, required like the email signup.
    phoneNumber: egyptianPhoneSchema,
  })
  .superRefine(checkSignupNeed)
  .transform(cleanSignupNeed);

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "البريد الإلكتروني مطلوب")
    .email("البريد الإلكتروني غير صحيح")
    .transform((value) => value.toLowerCase()),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "الرابط غير صالح"),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "تأكيد كلمة المرور مطلوب"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "تأكيد كلمة المرور غير مطابق",
  });
