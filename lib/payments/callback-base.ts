/**
 * Base URL a payment gateway sends the payer back to (and posts webhooks to):
 * the dashboard host — app.casho.store, or app.localhost:3000 in dev — never
 * the bare root domain. The port is kept (dropping it broke local returns).
 */
export function dashboardCallbackBase() {
  const raw = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL)?.replace(/\/$/, "");
  if (!raw) throw new Error("APP_URL is required for online payments");
  const rootDomain = process.env.ROOT_DOMAIN || "casho.store";
  try {
    const url = new URL(raw);
    if (url.hostname === rootDomain) return `${url.protocol}//app.${url.host}`;
  } catch {
    // fall through
  }
  return raw;
}
