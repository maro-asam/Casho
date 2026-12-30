import { NextRequest, NextResponse } from "next/server";
import { SIGNUP_REF_COOKIE, signupRefCookieOptions } from "@/lib/sales/ref-cookie";
import { SIGNUP_THEME_COOKIE, normalizeSignupTheme, signupThemeCookieOptions } from "@/lib/onboarding/theme-cookie";
import { SIGNUP_PLAN_COOKIE, signupPlanCookieOptions, signupPlanValue } from "@/lib/onboarding/plan-cookie";
import { normalizeReferralCode } from "@/lib/sales/rules";

const ROOT_DOMAIN = process.env.ROOT_DOMAIN || "casho.store";
const APP_URL = process.env.APP_URL || `https://app.${ROOT_DOMAIN}`;

const RESERVED_SUBDOMAINS = new Set(["www", "app", "casho"]);

const AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  // Needs a session (the page checks), but lives beside the auth pages, not under /dashboard.
  "/verify-email",
];

function isAuthPath(pathname: string) {
  return AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

function getHost(req: NextRequest) {
  const forwardedHost = req.headers.get("x-forwarded-host");
  return (forwardedHost || req.headers.get("host") || "")
    .split(":")[0]
    .toLowerCase();
}

function isStaticAsset(pathname: string) {
  return (
    pathname.startsWith("/_next") ||
    // Exact segment: "/api-keys" is a dashboard page, not an API route.
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  );
}

function getSubdomain(host: string) {
  if (!host) return null;

  if (host === "localhost" || host === "127.0.0.1") {
    return null;
  }

  if (host.endsWith(".localhost")) {
    const subdomain = host.replace(".localhost", "");
    return subdomain || null;
  }

  if (host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`) {
    return null;
  }

  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const subdomain = host.replace(`.${ROOT_DOMAIN}`, "");
    return subdomain || null;
  }

  return null;
}

function isCustomDomain(host: string): boolean {
  if (!host) return false;
  if (host === "localhost" || host === "127.0.0.1") return false;
  if (host.endsWith(".localhost")) return false;
  if (host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`) return false;
  if (host.endsWith(`.${ROOT_DOMAIN}`)) return false;
  return true;
}

// A warm instance serves many requests: remember each custom domain's slug for
// a minute (the same freshness as the fetch cache below) instead of calling
// the lookup route on every page and RSC prefetch. Failed lookups aren't
// cached; the size cap keeps junk Host headers from growing it.
const DOMAIN_CACHE_TTL_MS = 60_000;
const DOMAIN_CACHE_MAX = 500;
const domainCache = new Map<string, { slug: string | null; expires: number }>();

async function resolveCustomDomain(
  host: string,
  origin: string,
): Promise<string | null> {
  const cached = domainCache.get(host);
  if (cached && cached.expires > Date.now()) return cached.slug;
  try {
    const res = await fetch(
      `${origin}/api/internal/domain-lookup?domain=${encodeURIComponent(host)}`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const slug: string | null = data.slug ?? null;
    if (domainCache.size >= DOMAIN_CACHE_MAX) domainCache.clear();
    domainCache.set(host, { slug, expires: Date.now() + DOMAIN_CACHE_TTL_MS });
    return slug;
  } catch {
    return null;
  }
}

// slug → custom domain to redirect to (merchant turned the subdomain off), same
// one-minute memory as above. Most stores have none, and that's cached too.
const subdomainRedirectCache = new Map<string, { to: string | null; expires: number }>();

async function resolveSubdomainRedirect(
  slug: string,
  origin: string,
): Promise<string | null> {
  const cached = subdomainRedirectCache.get(slug);
  if (cached && cached.expires > Date.now()) return cached.to;
  try {
    const res = await fetch(
      `${origin}/api/internal/domain-lookup?slug=${encodeURIComponent(slug)}`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const to: string | null = data.redirectTo ?? null;
    if (subdomainRedirectCache.size >= DOMAIN_CACHE_MAX) subdomainRedirectCache.clear();
    subdomainRedirectCache.set(slug, { to, expires: Date.now() + DOMAIN_CACHE_TTL_MS });
    return to;
  } catch {
    return null;
  }
}

function withPathname(res: NextResponse, pathname: string): NextResponse {
  res.headers.set("x-pathname", pathname);
  return res;
}

/**
 * A `?ref=` on any Casho page (landing, pricing, signup — not storefronts) is
 * remembered for 30 days, so a rep's merchant who signs up later, from
 * another page or after Google, stays attributed. Signup validates the code.
 */
function rememberReferral(req: NextRequest, res: NextResponse): NextResponse {
  if (req.method !== "GET") return res;
  const code = normalizeReferralCode(req.nextUrl.searchParams.get("ref"));
  const theme = normalizeSignupTheme(req.nextUrl.searchParams.get("theme"));
  // Only on /register: `?plan=` means something else on /change-plan and /payment-status.
  const plan = req.nextUrl.pathname === "/register" ? signupPlanValue(req.nextUrl.searchParams.get("plan"), req.nextUrl.searchParams.get("cycle")) : null;
  if (!code && !theme && !plan) return res;
  const host = getHost(req);
  const subdomain = getSubdomain(host);
  if (isCustomDomain(host) || (subdomain !== null && subdomain !== "app")) return res;
  if (code) res.cookies.set(SIGNUP_REF_COOKIE, code, signupRefCookieOptions());
  // «ابدأ بالثيم ده» on casho.store/themes: onboarding opens on that theme.
  if (theme) res.cookies.set(SIGNUP_THEME_COOKIE, theme, signupThemeCookieOptions());
  // The pricing cards: onboarding's plan step opens on that plan and cycle.
  if (plan) res.cookies.set(SIGNUP_PLAN_COOKIE, plan, signupPlanCookieOptions());
  return res;
}

export async function proxy(req: NextRequest) {
  return rememberReferral(req, await route(req));
}

async function route(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("sessionToken");
  const host = getHost(req);

  if (isStaticAsset(pathname)) {
    return NextResponse.next();
  }

  const subdomain = getSubdomain(host);

  // ─── Root domain auth pages → redirect to app subdomain ──────────────────
  // prod: casho.store/login → app.casho.store/login
  // dev:  localhost:3000/login → app.localhost:3000/login
  // Dev only: the session cookie is host-only on app.localhost (prod shares it via
  // `.casho.store`), so pages that need a session must be served from there too.
  const needsAppHost = ["/admin", "/sales"].some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!subdomain && (isAuthPath(pathname) || (needsAppHost && process.env.NODE_ENV !== "production"))) {
    if (process.env.NODE_ENV !== "production") {
      const port = req.nextUrl.port ? `:${req.nextUrl.port}` : "";
      return NextResponse.redirect(
        `http://app.localhost${port}${pathname}${req.nextUrl.search}`,
      );
    }
    return NextResponse.redirect(
      `https://app.${ROOT_DOMAIN}${pathname}${req.nextUrl.search}`,
    );
  }

  // ─── app.casho.store (or app.localhost) → dashboard app ───────────────────
  if (subdomain === "app") {
    // Unauthenticated users go to /login (except auth pages themselves)
    if (!token && !isAuthPath(pathname)) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }

    // Analytics Center heatmap viewer: Casho's own site pages, served on the app
    // host so the viewer's iframe is same-origin and can draw on the page.
    // Signed-in only (checked above); never indexed.
    if (pathname === "/_site" || pathname.startsWith("/_site/")) {
      const url = req.nextUrl.clone();
      url.pathname = pathname.slice("/_site".length) || "/";
      const res = NextResponse.rewrite(url);
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return withPathname(res, url.pathname);
    }

    // Rewrite clean paths → /dashboard prefix (internal Next.js routing)
    // e.g. /orders → /dashboard/orders, / → /dashboard
    // Paths that map directly to their own top-level routes (no rewrite needed)
    const DIRECT_PATHS = ["/builder", "/store", "/pos", "/onboarding", "/print", "/sales", "/admin"];
    if (
      !pathname.startsWith("/dashboard") &&
      !isAuthPath(pathname) &&
      !DIRECT_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))
    ) {
      const url = req.nextUrl.clone();
      url.pathname = pathname === "/" ? "/dashboard" : `/dashboard${pathname}`;
      return withPathname(NextResponse.rewrite(url), url.pathname);
    }

    return withPathname(NextResponse.next(), pathname);
  }

  // ─── Protect /dashboard and /builder on other domains (localhost dev) ──────
  if (
    !token &&
    (pathname.startsWith("/dashboard") || pathname.startsWith("/builder"))
  ) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // ─── Custom domains → resolve slug via internal API ──────────────────────
  if (isCustomDomain(host) && !pathname.startsWith("/store/")) {
    const origin = `${req.nextUrl.protocol}//${req.nextUrl.host}`;
    const slug = await resolveCustomDomain(host, origin);
    if (slug) {
      const url = req.nextUrl.clone();
      url.pathname =
        pathname === "/" ? `/store/${slug}` : `/store/${slug}${pathname}`;
      return NextResponse.rewrite(url);
    }
    // Unknown custom domain — fall through to 404
    return NextResponse.next();
  }

  // ─── Store subdomains → /store/[slug] ─────────────────────────────────────
  if (
    subdomain &&
    !RESERVED_SUBDOMAINS.has(subdomain) &&
    !pathname.startsWith("/store/")
  ) {
    // Subdomain turned off for a live custom domain → send visitors (and old
    // shared links) there, same path. Page loads only: a server action posted
    // from an already-open tab still lands. Temporary (307), not 301 — the
    // merchant can turn it back on, and browsers would cache a 301 for good.
    if (req.method === "GET" || req.method === "HEAD") {
      const origin = `${req.nextUrl.protocol}//${req.nextUrl.host}`;
      const target = await resolveSubdomainRedirect(subdomain, origin);
      if (target) {
        return NextResponse.redirect(`https://${target}${pathname}${req.nextUrl.search}`);
      }
    }

    const url = req.nextUrl.clone();

    url.pathname =
      pathname === "/"
        ? `/store/${subdomain}`
        : `/store/${subdomain}${pathname}`;

    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  // Only page requests (and the server actions posted to them) need the proxy.
  // API routes, Next internals and anything with a file extension are passed
  // straight through by isStaticAsset() anyway, so keep them out entirely —
  // each skipped path is one less proxy invocation. "api/" keeps its slash:
  // "/api-keys" is a dashboard page.
  matcher: ["/((?!api/|_next/|.*\\.).*)"],
};
