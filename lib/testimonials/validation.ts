import { z } from "zod";

// One merchant review («آراء التجار») as the admin form sends it. Pure.

export const QUOTE_MAX = 280;

const optionalUrl = (message: string) =>
  z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .max(1000, "الرابط طويل جدًا")
        .refine((v) => {
          try {
            const u = new URL(v);
            return u.protocol === "https:" || u.protocol === "http:";
          } catch {
            return false;
          }
        }, message),
    ])
    .optional()
    .transform((v) => (v ? v.trim() : null));

export const testimonialSchema = z.object({
  name: z.string().trim().min(2, "اكتب اسم التاجر").max(60, "الحد الأقصى ٦٠ حرف"),
  storeName: z.string().trim().min(2, "اكتب اسم المتجر").max(60, "الحد الأقصى ٦٠ حرف"),
  storeUrl: optionalUrl("اكتب رابط كامل يبدأ بـ https://"),
  quote: z.string().trim().min(10, "اكتب كلام التاجر").max(QUOTE_MAX, `الحد الأقصى ${QUOTE_MAX} حرف`),
  photoUrl: optionalUrl("ارفع صورة أو حط رابط صورة"),
  published: z.boolean().default(true),
});

export type TestimonialInput = z.input<typeof testimonialSchema>;

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
