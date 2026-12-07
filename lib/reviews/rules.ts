// Customer reviews: shoppers write a review on the product page (when the
// merchant turned it on — StoreSettings.customerReviews) and it waits as
// PENDING until the merchant approves it at /dashboard/reviews. Only APPROVED
// reviews reach the storefront. Pure rules here; the DB side is in ./server.ts.

import type { ProductReviewStatus } from "@prisma/client";

import { canonicalPhone } from "@/lib/fraud/phone";
import { normalizePhone } from "@/lib/store/order-input";

/** What the storefront may show. Every public read of ProductReview filters on it. */
export const PUBLISHED_REVIEW = { status: "APPROVED" } as const satisfies { status: ProductReviewStatus };

export const REVIEW_LIMITS = {
  name: { min: 2, max: 60 },
  content: { min: 10, max: 2000 },
  /** Waiting reviews per store: past this the store stops taking new ones until the merchant catches up. */
  pendingPerStore: 300,
} as const;

const MINUTE = 60 * 1000;

/** Reviews sent, by where they came from. Counted on ProductReview rows (ipAddress), so they hold across instances. */
export const REVIEW_RATE_LIMITS = {
  ipPerStore: { max: 5, windowMs: 60 * MINUTE },
  ipGlobal: { max: 15, windowMs: 60 * MINUTE },
} as const;

export type CustomerReviewInput = {
  name: string;
  rating: number;
  content: string;
  /** Optional, never shown: lets the merchant see it matches an order. */
  phone?: string | null;
};

export type CleanCustomerReview = {
  customerName: string;
  rating: number;
  content: string;
  /** Canonical ("01XXXXXXXXX" for Egyptian mobiles), or null. */
  customerPhone: string | null;
};

export type ReviewField = "rating" | "name" | "content" | "phone";

/** Drops control characters (newlines in a name, zero-width tricks) and collapses spaces. */
function cleanLine(value: string) {
  return value.replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g, " ").replace(/\s+/g, " ").trim();
}

/** Keeps line breaks (a review may have paragraphs), at most one blank line in a row. */
function cleanBody(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f​-‏‪-‮]/g, " ")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const LINK = /(https?:\/\/|www\.)\S+/i;

/** Checks and cleans what a shopper typed. Messages are Arabic source keys (translated where shown). */
export function validateCustomerReview(
  input: CustomerReviewInput,
): { ok: true; data: CleanCustomerReview } | { ok: false; field: ReviewField; message: string } {
  const rating = Math.round(Number(input?.rating));
  if (!(rating >= 1 && rating <= 5)) return { ok: false, field: "rating", message: "اختار تقييمك من نجمة لـ ٥ نجوم." };

  const customerName = cleanLine(String(input?.name ?? ""));
  if (customerName.length < REVIEW_LIMITS.name.min) return { ok: false, field: "name", message: "اكتب اسمك (حرفين على الأقل)." };
  if (customerName.length > REVIEW_LIMITS.name.max) return { ok: false, field: "name", message: "الاسم طويل." };

  const content = cleanBody(String(input?.content ?? ""));
  if (content.length < REVIEW_LIMITS.content.min) return { ok: false, field: "content", message: "اكتب رأيك في المنتج (١٠ حروف على الأقل)." };
  if (content.length > REVIEW_LIMITS.content.max) return { ok: false, field: "content", message: "التقييم طويل (٢٠٠٠ حرف بالكتير)." };
  if (LINK.test(content) || LINK.test(customerName)) return { ok: false, field: "content", message: "مينفعش التقييم يكون فيه لينكات." };

  let customerPhone: string | null = null;
  const rawPhone = normalizePhone(String(input?.phone ?? ""));
  if (rawPhone) {
    if (!/^\+?\d{8,15}$/.test(rawPhone)) return { ok: false, field: "phone", message: "رقم الموبايل غير صحيح" };
    customerPhone = canonicalPhone(rawPhone);
  }

  return { ok: true, data: { customerName, rating, content, customerPhone } };
}

/** Status changes the merchant can make. Approving publishes; rejecting hides it but keeps it (it can be approved later). */
export type ReviewDecision = "approve" | "reject";

export function statusFor(decision: ReviewDecision): ProductReviewStatus {
  return decision === "approve" ? "APPROVED" : "REJECTED";
}

/** A shopper's words are theirs: the merchant may publish, reject or delete a customer review, never reword it. */
export function canEditReview(source: "MERCHANT" | "CUSTOMER") {
  return source === "MERCHANT";
}
