/**
 * "إنت فين دلوقتي؟": where the merchant is today and why they need Casho,
 * asked at signup (email and Google) and saved as keys on
 * `User.signupNeed` / `User.currentPlatform`. It opens onboarding on the right
 * import and decides the recommended plan. Null on older accounts.
 */
import { z } from "zod";

export const SIGNUP_NEEDS = ["BRAND_NO_WEBSITE", "STARTING", "MIGRATING", "PHYSICAL_SHOP", "EXPLORING"] as const;
export type SignupNeed = (typeof SIGNUP_NEEDS)[number];

export const CURRENT_PLATFORMS = ["SHOPIFY", "WOOCOMMERCE", "OTHER", "CUSTOM"] as const;
export type CurrentPlatform = (typeof CURRENT_PLATFORMS)[number];

export const SIGNUP_NEED_COPY: Record<SignupNeed, { title: string; line: string }> = {
  BRAND_NO_WEBSITE: { title: "عندي براند ومعنديش ويبسايت", line: "ببيع على السوشيال أو الواتساب وعايز متجر باسمي" },
  STARTING: { title: "لسه ببدأ مشروعي", line: "بجهّز البراند وعايز أبدأ صح من الأول" },
  MIGRATING: { title: "عندي ويبسايت وعايز أنقله", line: "عايز أحوّل متجري الحالي على كاشو" },
  PHYSICAL_SHOP: { title: "عندي محل", line: "عايز كاشير وأونلاين على نفس المخزون" },
  EXPLORING: { title: "بتفرّج لسه", line: "عايز أجرّب وأشوف كاشو يناسبني ولا لأ" },
};

export const CURRENT_PLATFORM_LABELS: Record<CurrentPlatform, string> = {
  SHOPIFY: "Shopify",
  WOOCOMMERCE: "WooCommerce",
  OTHER: "منصة تانية",
  CUSTOM: "موقع برمجة خاصة",
};

const oneOf = <T extends string>(list: readonly T[], value: unknown): T | null => (list as readonly unknown[]).includes(value) ? (value as T) : null;

/** A saved (or typed) value, or null when it isn't a known key. */
export const readSignupNeed = (value: unknown) => oneOf(SIGNUP_NEEDS, value);
export const readCurrentPlatform = (value: unknown) => oneOf(CURRENT_PLATFORMS, value);

/** The question is answered: a need, and for a move the platform it's from. */
export const isNeedAnswered = (need: SignupNeed | null, platform: CurrentPlatform | null) => !!need && (need !== "MIGRATING" || !!platform);

/** The fields both signup schemas add; pair with `checkSignupNeed` and `cleanSignupNeed`. */
export const signupNeedFields = {
  signupNeed: z.enum(SIGNUP_NEEDS, { message: "اختار الوضع الأقرب ليك" }),
  currentPlatform: z.string().trim().optional(),
};

type NeedInput = { signupNeed: SignupNeed; currentPlatform?: string };

/** The current platform is required for a move, and only then. */
export function checkSignupNeed(data: NeedInput, ctx: z.RefinementCtx) {
  if (data.signupNeed === "MIGRATING" && !readCurrentPlatform(data.currentPlatform)) {
    ctx.addIssue({ code: "custom", path: ["currentPlatform"], message: "اختار متجرك الحالي على إيه" });
  }
}

export function cleanSignupNeed<T extends NeedInput>(data: T) {
  return { ...data, currentPlatform: data.signupNeed === "MIGRATING" ? readCurrentPlatform(data.currentPlatform) : null };
}

/** The answer as display parts in Arabic: ["عندي ويبسايت وعايز أنقله", "Shopify"]. Empty when never asked. */
export function signupNeedParts(user: { signupNeed?: string | null; currentPlatform?: string | null }): string[] {
  const need = readSignupNeed(user.signupNeed);
  if (!need) return [];
  const platform = readCurrentPlatform(user.currentPlatform);
  return [SIGNUP_NEED_COPY[need].title, ...(platform ? [CURRENT_PLATFORM_LABELS[platform]] : [])];
}

/** The importer onboarding opens on, when we have one for the platform they're leaving. */
export function importPlatformFor(user: { signupNeed?: string | null; currentPlatform?: string | null }): "shopify" | "woocommerce" | null {
  if (user.signupNeed !== "MIGRATING") return null;
  return user.currentPlatform === "SHOPIFY" ? "shopify" : user.currentPlatform === "WOOCOMMERCE" ? "woocommerce" : null;
}
