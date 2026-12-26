/**
 * The theme a visitor picked on casho.store/themes («ابدأ بالثيم ده» →
 * `/register?theme=<id>`), remembered for 7 days so onboarding opens on it
 * even after Google login or a later visit. No DB or theme registry here, so
 * the proxy can import it; onboarding checks the id is a theme open to all.
 */
export const SIGNUP_THEME_COOKIE = "signupTheme";

const MAX_AGE = 60 * 60 * 24 * 7;

/** A plausible theme id (lowercase letters, short), else null. */
export function normalizeSignupTheme(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().toLowerCase();
  return /^[a-z]{2,24}$/.test(v) ? v : null;
}

export function signupThemeCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    path: "/",
    // Shared by casho.store (themes, signup) and app.casho.store (onboarding).
    ...(isProduction ? { domain: `.${process.env.ROOT_DOMAIN || "casho.store"}` } : {}),
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    maxAge: MAX_AGE,
  };
}
