/**
 * The plan a visitor picked before setting up their store: on the pricing
 * cards (`/register?plan=<slug>&cycle=<monthly|yearly>`), then on onboarding's
 * plan step. Remembered for 7 days so it survives Google login, email
 * verification and leaving the wizard; cleared once onboarding saves it. No DB
 * here, so the proxy can import it; onboarding checks the slug is an active plan.
 */
export const SIGNUP_PLAN_COOKIE = "signupPlan";

const MAX_AGE = 60 * 60 * 24 * 7;

export type SignupPlan = { slug: string; cycle: "MONTHLY" | "YEARLY" };

/** The cookie's value for a plausible plan slug, else null. Anything but "yearly" is monthly. */
export function signupPlanValue(slug: string | null | undefined, cycle: string | null | undefined): string | null {
  const s = (slug ?? "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,31}$/.test(s)) return null;
  return `${s}.${(cycle ?? "").trim().toLowerCase() === "yearly" ? "yearly" : "monthly"}`;
}

export function readSignupPlan(value: string | null | undefined): SignupPlan | null {
  const [slug, cycle] = (value ?? "").split(".");
  const clean = signupPlanValue(slug, cycle);
  return clean ? { slug: clean.split(".")[0], cycle: clean.endsWith(".yearly") ? "YEARLY" : "MONTHLY" } : null;
}

function cookieScope() {
  const isProduction = process.env.NODE_ENV === "production";
  // Shared by casho.store (pricing) and app.casho.store (signup, onboarding).
  return { path: "/", ...(isProduction ? { domain: `.${process.env.ROOT_DOMAIN || "casho.store"}` } : {}) };
}

export function signupPlanCookieOptions() {
  return { ...cookieScope(), httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, maxAge: MAX_AGE };
}

/** What `cookies().delete()` needs (a delete has to name the same domain). */
export function signupPlanCookieDelete() {
  return { name: SIGNUP_PLAN_COOKIE, ...cookieScope() };
}
