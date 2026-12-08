/**
 * Kashier — Casho's own account, for merchants paying Casho (balance top-ups).
 * https://developers.kashier.io/docs/accept-payments/payment-sessions
 *
 * v3 Payment Sessions: the server opens a session with the secret key, the
 * merchant pays on Kashier's hosted page (cards + mobile wallets), and the
 * payment is only believed server-side — a signed webhook, a signed redirect,
 * or Kashier's own answer about the session (lib/payments/kashier-topup.ts).
 *
 * Env: KASHIER_MERCHANT_ID (MID-…), KASHIER_PAYMENT_API_KEY (Integrations →
 * Payment API Key: signs webhooks/redirects), KASHIER_SECRET_KEY (ksk_test_… /
 * ksk_live_…: opens and reads sessions). The secret key's prefix picks test or
 * live; KASHIER_MODE is only read for a key without one. Online top-ups stay
 * hidden until all three are set.
 *
 * Amounts: Kashier speaks major units as decimal strings ("100.00"); we keep piasters.
 */
import crypto from "crypto";

export type KashierMode = "test" | "live";

export type KashierConfig = {
  mode: KashierMode;
  merchantId: string;
  /** Payment API Key — HMAC key for webhook / redirect signatures. */
  apiKey: string;
  /** Secret key — authorizes the REST API. */
  secretKey: string;
  apiBase: string;
};

const env = (name: string) => process.env[name]?.trim().replace(/^["']|["']$/g, "") || null;

/** Casho's account, or null while any key is missing (online top-ups off). */
export function getKashierConfig(): KashierConfig | null {
  const merchantId = env("KASHIER_MERCHANT_ID");
  const apiKey = env("KASHIER_PAYMENT_API_KEY");
  const secretKey = env("KASHIER_SECRET_KEY");
  if (!merchantId || !apiKey || !secretKey) return null;
  const mode = kashierMode(secretKey, env("KASHIER_MODE"));
  return { mode, merchantId, apiKey, secretKey, apiBase: mode === "live" ? "https://api.kashier.io" : "https://test-api.kashier.io" };
}

export function kashierMode(secretKey: string, fallback?: string | null): KashierMode {
  const fromKey = /^ksk_(test|live)_/.exec(secretKey)?.[1];
  if (fromKey) return fromKey as KashierMode;
  return fallback?.toLowerCase() === "live" ? "live" : "test";
}

export function piastersToKashierAmount(piasters: number) {
  if (!Number.isInteger(piasters) || piasters <= 0) throw new Error("Invalid Kashier amount");
  return (piasters / 100).toFixed(2);
}

export function kashierAmountToPiasters(amount: unknown): number | null {
  if (amount === null || amount === undefined || amount === "") return null;
  const parsed = Number(amount);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
}

// ─── How a payment ended ─────────────────────────────────────────────────────

export type KashierOutcome = "paid" | "failed" | "pending";

/** What one source (webhook, redirect, session lookup) says about a payment. */
export type KashierProof = {
  outcome: KashierOutcome;
  /** null when the source didn't say. */
  amountPiasters: number | null;
  currency: string | null;
  merchantOrderId: string | null;
  reference: string | null;
  /** The raw status, for logs and the "abandoned" rule. */
  status: string | null;
};

const SESSION_FAILED = new Set(["FAILED", "EXPIRED", "REJECTED", "VOIDED", "REVERSED"]);
/** Nobody paid (yet) — a session still in one of these after it expired is dead. */
export const SESSION_UNPAID = new Set(["CREATED", "OPENED", "ABANDONED"]);

/** A payment session's status: PAID, FAILED, EXPIRED… (anything else is still open). */
export function sessionOutcome(status: unknown): KashierOutcome {
  const s = String(status ?? "").toUpperCase();
  if (s === "PAID") return "paid";
  return SESSION_FAILED.has(s) ? "failed" : "pending";
}

/** A transaction's status in a webhook / redirect: SUCCESS, FAILURE, PENDING. */
export function transactionOutcome(status: unknown): KashierOutcome {
  const s = String(status ?? "").toUpperCase();
  if (s === "SUCCESS") return "paid";
  return s === "FAILURE" || s === "FAILED" ? "failed" : "pending";
}

const text = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));

// ─── Signatures ──────────────────────────────────────────────────────────────

function hmacHex(key: string, payload: string) {
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

function sameHex(a: string, b: string) {
  try {
    const x = Buffer.from(a, "hex");
    const y = Buffer.from(b.trim().toLowerCase(), "hex");
    return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
  } catch {
    return false;
  }
}

/** encodeURIComponent, plus the characters `query-string` (Kashier's Node sample) also escapes. */
const strictEncode = (v: string) => encodeURIComponent(v).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * The string a webhook is signed over: `data.signatureKeys` sorted, `key=value`
 * joined with `&`, values URL-encoded. The docs and their samples disagree on
 * the encoding, so both spellings are produced.
 */
export function kashierWebhookPayloads(data: Record<string, unknown>): string[] {
  const keys = Array.isArray(data.signatureKeys) ? data.signatureKeys.filter((k): k is string => typeof k === "string").sort() : [];
  if (keys.length === 0) return [];
  const build = (encode: (v: string) => string) =>
    keys
      .filter((k) => data[k] !== undefined && data[k] !== null)
      .map((k) => `${k}=${encode(String(data[k]))}`)
      .join("&");
  return [...new Set([build(encodeURIComponent), build(strictEncode)])];
}

/** The webhook's `x-kashier-signature`, checked with the Payment API Key. */
export function verifyKashierWebhook(data: Record<string, unknown>, signature: string | null, apiKey: string) {
  if (!signature) return false;
  return kashierWebhookPayloads(data).some((payload) => sameHex(hmacHex(apiKey, payload), signature));
}

const REDIRECT_FIELDS = [
  "paymentStatus",
  "cardDataToken",
  "maskedCard",
  "merchantOrderId",
  "orderId",
  "cardBrand",
  "orderReference",
  "transactionId",
  "amount",
  "currency",
] as const;

/**
 * The redirect's `signature`: the fixed field list in order (the docs write
 * "null" for a missing field, older samples an empty value), or — what Casho's
 * earlier Kashier integration also accepted — every field as received.
 */
export function kashierRedirectPayloads(params: URLSearchParams): string[] {
  const fixed = (missing: string) => REDIRECT_FIELDS.map((k) => `${k}=${params.get(k) ?? missing}`).join("&");
  const asReceived = Array.from(params.entries())
    .filter(([k]) => k !== "signature" && k !== "mode")
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return [...new Set([fixed("null"), fixed(""), asReceived])];
}

export function verifyKashierRedirect(params: URLSearchParams, apiKey: string) {
  const signature = params.get("signature");
  if (!signature) return false;
  return kashierRedirectPayloads(params).some((payload) => sameHex(hmacHex(apiKey, payload), signature));
}

/** A signed redirect, as a proof. Call only after `verifyKashierRedirect`. */
export function proofFromRedirect(params: URLSearchParams): KashierProof {
  return {
    outcome: transactionOutcome(params.get("paymentStatus")),
    amountPiasters: kashierAmountToPiasters(params.get("amount")),
    currency: text(params.get("currency")),
    merchantOrderId: text(params.get("merchantOrderId")),
    reference: text(params.get("transactionId")) ?? text(params.get("orderReference")),
    status: text(params.get("paymentStatus")),
  };
}

/** A signed webhook's `data`, as a proof. Call only after `verifyKashierWebhook`. */
export function proofFromWebhook(data: Record<string, unknown>): KashierProof {
  return {
    outcome: transactionOutcome(data.status),
    amountPiasters: kashierAmountToPiasters(data.amount),
    currency: text(data.currency),
    merchantOrderId: text(data.merchantOrderId),
    reference: text(data.transactionId) ?? text(data.kashierOrderId),
    status: text(data.status),
  };
}

/**
 * Old callers (the retired storefront-order callback) check a redirect against
 * Casho's own key; false when Kashier isn't configured.
 */
export function verifyKashierCallbackSignature(params: URLSearchParams) {
  const config = getKashierConfig();
  return !!config && verifyKashierRedirect(params, config.apiKey);
}

// ─── REST API ────────────────────────────────────────────────────────────────

async function kashierFetch(config: KashierConfig, path: string, init?: { method?: "GET" | "POST"; body?: unknown }) {
  const res = await fetch(`${config.apiBase}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: config.secretKey,
      "api-key": config.apiKey,
      Accept: "application/json",
      ...(init?.body !== undefined && { "Content-Type": "application/json" }),
    },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) throw new Error(`Kashier ${path} → ${res.status}: ${JSON.stringify(json)?.slice(0, 500)}`);
  return json ?? {};
}

export type KashierSessionInput = {
  /** Our reference (the top-up id) — comes back as merchantOrderId. */
  orderId: string;
  amountPiasters: number;
  merchantRedirect: string;
  serverWebhook: string;
  display: "ar" | "en";
  customer: { email: string; reference: string };
  description: string;
  metaData?: Record<string, string>;
  /** How long the page stays payable. */
  ttlMinutes: number;
};

/** Opens a hosted payment page; returns its id and the URL to send the payer to. */
export async function createKashierSession(config: KashierConfig, input: KashierSessionInput) {
  const json = await kashierFetch(config, "/v3/payment/sessions", {
    method: "POST",
    body: {
      merchantId: config.merchantId,
      order: input.orderId,
      amount: piastersToKashierAmount(input.amountPiasters),
      currency: "EGP",
      paymentType: "credit",
      type: "one-time",
      allowedMethods: "card,wallet",
      defaultMethod: "card",
      display: input.display,
      expireAt: new Date(Date.now() + input.ttlMinutes * 60_000).toISOString(),
      maxFailureAttempts: 3,
      merchantRedirect: input.merchantRedirect,
      serverWebhook: input.serverWebhook,
      failureRedirect: true,
      redirectMethod: "get",
      interactionSource: "ECOMMERCE",
      enable3DS: true,
      manualCapture: false,
      brandColor: "rgba(20, 71, 230, 1)",
      description: input.description,
      customer: input.customer,
      metaData: input.metaData ?? {},
    },
  });
  const session = (typeof json.sessionUrl === "string" ? json : json.data) as Record<string, unknown> | undefined;
  const url = typeof session?.sessionUrl === "string" ? session.sessionUrl : null;
  const id = text(session?._id) ?? text(session?.sessionId) ?? (url ? /\/session\/([^/?#]+)/.exec(url)?.[1] ?? null : null);
  if (!url || !id) throw new Error(`Kashier session: no sessionUrl/_id in ${JSON.stringify(json).slice(0, 500)}`);
  return { id, url };
}

/** Kashier's own answer about a session: the source of truth when no signed callback came. */
export async function fetchKashierSession(config: KashierConfig, sessionId: string): Promise<KashierProof> {
  const json = await kashierFetch(config, `/v3/payment/sessions/${encodeURIComponent(sessionId)}/payment`);
  const data = (json.data && typeof json.data === "object" ? json.data : json) as Record<string, unknown>;
  const orderId = text(data.orderId);
  return {
    outcome: sessionOutcome(data.status),
    amountPiasters: kashierAmountToPiasters(data.amount),
    currency: text(data.currency),
    merchantOrderId: text(data.merchantOrderId),
    reference: orderId && orderId !== "NA" ? orderId : sessionId,
    status: text(data.status),
  };
}
