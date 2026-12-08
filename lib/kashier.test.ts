import crypto from "crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createKashierSession,
  fetchKashierSession,
  getKashierConfig,
  kashierAmountToPiasters,
  kashierMode,
  kashierWebhookPayloads,
  piastersToKashierAmount,
  proofFromRedirect,
  proofFromWebhook,
  sessionOutcome,
  transactionOutcome,
  verifyKashierRedirect,
  verifyKashierWebhook,
  type KashierConfig,
} from "./kashier";

const API_KEY = "11111";
const sign = (payload: string, key = API_KEY) => crypto.createHmac("sha256", key).update(payload).digest("hex");

const config: KashierConfig = {
  mode: "test",
  merchantId: "MID-1-2",
  apiKey: API_KEY,
  secretKey: "ksk_test_abc",
  apiBase: "https://test-api.kashier.io",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("config", () => {
  it("stays off until all three keys are set", () => {
    vi.stubEnv("KASHIER_MERCHANT_ID", "MID-1-2");
    vi.stubEnv("KASHIER_PAYMENT_API_KEY", "key");
    vi.stubEnv("KASHIER_SECRET_KEY", "");
    expect(getKashierConfig()).toBeNull();
    vi.stubEnv("KASHIER_SECRET_KEY", "ksk_live_xyz");
    expect(getKashierConfig()).toMatchObject({ mode: "live", apiBase: "https://api.kashier.io" });
  });

  it("reads test / live from the secret key, then KASHIER_MODE", () => {
    expect(kashierMode("ksk_test_1", "live")).toBe("test");
    expect(kashierMode("ksk_live_1")).toBe("live");
    expect(kashierMode("legacy-key", "live")).toBe("live");
    expect(kashierMode("legacy-key")).toBe("test");
  });
});

describe("amounts", () => {
  it("speaks major units, keeps piasters", () => {
    expect(piastersToKashierAmount(10050)).toBe("100.50");
    expect(piastersToKashierAmount(1000)).toBe("10.00");
    expect(() => piastersToKashierAmount(0)).toThrow();
    expect(kashierAmountToPiasters("100.50")).toBe(10050);
    expect(kashierAmountToPiasters(1)).toBe(100);
    expect(kashierAmountToPiasters("")).toBeNull();
    expect(kashierAmountToPiasters("abc")).toBeNull();
  });
});

describe("outcomes", () => {
  it("maps session and transaction statuses", () => {
    expect(sessionOutcome("PAID")).toBe("paid");
    expect(sessionOutcome("EXPIRED")).toBe("failed");
    expect(sessionOutcome("FAILED")).toBe("failed");
    expect(sessionOutcome("OPENED")).toBe("pending");
    expect(sessionOutcome("ABANDONED")).toBe("pending");
    expect(sessionOutcome(undefined)).toBe("pending");
    expect(transactionOutcome("SUCCESS")).toBe("paid");
    expect(transactionOutcome("FAILURE")).toBe("failed");
    expect(transactionOutcome("PENDING")).toBe("pending");
  });
});

describe("webhook signature", () => {
  const data = {
    merchantOrderId: "topup-1",
    kashierOrderId: "ko-9",
    orderReference: "TEST-ORD-1",
    transactionId: "TX-1",
    status: "SUCCESS",
    method: "card",
    amount: 100,
    currency: "EGP",
    channel: "online | e-commerce",
    transactionResponseCode: "00",
    card: { cardBrand: "Visa" },
    signatureKeys: ["status", "amount", "merchantOrderId", "channel", "currency", "transactionId", "method", "orderReference", "kashierOrderId", "transactionResponseCode"],
  };
  const docPayload =
    "amount=100&channel=online%20%7C%20e-commerce&currency=EGP&kashierOrderId=ko-9&merchantOrderId=topup-1" +
    "&method=card&orderReference=TEST-ORD-1&status=SUCCESS&transactionId=TX-1&transactionResponseCode=00";

  it("signs the sorted signatureKeys with URL-encoded values (the docs' example)", () => {
    expect(kashierWebhookPayloads(data)).toContain(docPayload);
    expect(verifyKashierWebhook(data, sign(docPayload), API_KEY)).toBe(true);
    expect(verifyKashierWebhook(data, sign(docPayload).toUpperCase(), API_KEY)).toBe(true);
  });

  it("does not reorder the payload it was given", () => {
    const copy = { ...data, signatureKeys: [...data.signatureKeys] };
    kashierWebhookPayloads(copy);
    expect(copy.signatureKeys).toEqual(data.signatureKeys);
  });

  it("also accepts query-string's stricter encoding", () => {
    const odd = { ...data, transactionResponseMessage: "it's (ok)!", signatureKeys: ["status", "transactionResponseMessage"] };
    const strict = "status=SUCCESS&transactionResponseMessage=it%27s%20%28ok%29%21";
    expect(verifyKashierWebhook(odd, sign(strict), API_KEY)).toBe(true);
  });

  it("refuses tampered data, another key or no header", () => {
    const signature = sign(docPayload);
    expect(verifyKashierWebhook({ ...data, amount: 1 }, signature, API_KEY)).toBe(false);
    expect(verifyKashierWebhook(data, signature, "other-key")).toBe(false);
    expect(verifyKashierWebhook(data, null, API_KEY)).toBe(false);
    expect(verifyKashierWebhook({ ...data, signatureKeys: [] }, sign(""), API_KEY)).toBe(false);
  });

  it("reads a proof from the signed fields", () => {
    expect(proofFromWebhook(data)).toEqual({
      outcome: "paid",
      amountPiasters: 10000,
      currency: "EGP",
      merchantOrderId: "topup-1",
      reference: "TX-1",
      status: "SUCCESS",
    });
  });
});

describe("redirect signature", () => {
  const fields = {
    paymentStatus: "SUCCESS",
    cardDataToken: "",
    maskedCard: "411111******1111",
    merchantOrderId: "topup-1",
    orderId: "ko-9",
    cardBrand: "Visa",
    orderReference: "TEST-ORD-1",
    transactionId: "TX-1",
    amount: "100.00",
    currency: "EGP",
  };
  const ordered = Object.entries(fields)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  it("checks the fixed field list (mode isn't signed)", () => {
    const params = new URLSearchParams({ ...fields, signature: sign(ordered), mode: "test" });
    expect(verifyKashierRedirect(params, API_KEY)).toBe(true);
    expect(proofFromRedirect(params)).toMatchObject({ outcome: "paid", amountPiasters: 10000, merchantOrderId: "topup-1", reference: "TX-1" });
  });

  it("writes null for a field Kashier left out", () => {
    const { cardDataToken: _omit, ...rest } = fields;
    void _omit;
    const payload = ordered.replace("cardDataToken=", "cardDataToken=null");
    const params = new URLSearchParams({ ...rest, signature: sign(payload) });
    expect(verifyKashierRedirect(params, API_KEY)).toBe(true);
  });

  it("refuses a changed status or amount", () => {
    const signature = sign(ordered);
    expect(verifyKashierRedirect(new URLSearchParams({ ...fields, amount: "1.00", signature }), API_KEY)).toBe(false);
    expect(verifyKashierRedirect(new URLSearchParams({ ...fields, paymentStatus: "FAILURE", signature }), API_KEY)).toBe(false);
    expect(verifyKashierRedirect(new URLSearchParams(fields), API_KEY)).toBe(false);
  });
});

describe("REST API", () => {
  const input = {
    orderId: "topup-1",
    amountPiasters: 25000,
    merchantRedirect: "https://app.casho.store/api/payments/kashier/topup/topup-1",
    serverWebhook: "https://app.casho.store/api/payments/kashier/topup/topup-1",
    display: "ar" as const,
    customer: { email: "m@example.com", reference: "store-1" },
    description: "Casho balance top-up",
    ttlMinutes: 60,
  };

  it("opens a session with the secret key and returns its page", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ _id: "sess_1", status: "CREATED", sessionUrl: "https://payments.kashier.io/session/sess_1?mode=test" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(createKashierSession(config, input)).resolves.toEqual({ id: "sess_1", url: "https://payments.kashier.io/session/sess_1?mode=test" });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://test-api.kashier.io/v3/payment/sessions");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ Authorization: "ksk_test_abc", "api-key": API_KEY });
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      merchantId: "MID-1-2",
      order: "topup-1",
      amount: "250.00",
      currency: "EGP",
      allowedMethods: "card,wallet",
      merchantRedirect: input.merchantRedirect,
      serverWebhook: input.serverWebhook,
      customer: input.customer,
      display: "ar",
    });
    expect(new Date(body.expireAt).getTime()).toBeGreaterThan(Date.now() + 59 * 60_000);
  });

  it("finds the session id in the page URL when _id is missing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { sessionUrl: "https://payments.kashier.io/session/abc123?mode=test" } })));
    await expect(createKashierSession(config, input)).resolves.toMatchObject({ id: "abc123" });
  });

  it("throws with Kashier's answer when it refuses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ message: "Invalid merchant" }, { status: 401 })));
    await expect(createKashierSession(config, input)).rejects.toThrow(/401.*Invalid merchant/);
  });

  it("reads a session's payment as a proof", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ message: "success", data: { sessionId: "sess_1", status: "PAID", amount: "250.00", currency: "EGP", merchantOrderId: "topup-1", orderId: "ko-9" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchKashierSession(config, "sess_1")).resolves.toEqual({
      outcome: "paid",
      amountPiasters: 25000,
      currency: "EGP",
      merchantOrderId: "topup-1",
      reference: "ko-9",
      status: "PAID",
    });
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("https://test-api.kashier.io/v3/payment/sessions/sess_1/payment");
  });

  it("keeps the session id as the reference before an order exists", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { status: "OPENED", amount: "250.00", orderId: "NA" } })));
    await expect(fetchKashierSession(config, "sess_1")).resolves.toMatchObject({ outcome: "pending", reference: "sess_1", status: "OPENED" });
  });
});
