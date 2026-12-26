import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { prismaMock, createUserSession, google } = vi.hoisted(() => {
  process.env.APP_URL = "https://casho.store";
  process.env.ROOT_DOMAIN = "casho.store";
  process.env.GOOGLE_CLIENT_SECRET = "test-secret";
  return {
    prismaMock: {
      user: { findUnique: vi.fn(), update: vi.fn() },
      session: { deleteMany: vi.fn() },
      $transaction: vi.fn(),
    },
    createUserSession: vi.fn(),
    google: { sub: "g1", email: "Sara@Shop.com", name: "Sara", email_verified: true } as Record<string, unknown>,
  };
});
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth/session", () => ({ createUserSession }));
vi.mock("@/lib/analytics/server-events", () => ({ recordLogin: vi.fn() }));
vi.mock("@/lib/team/account-access", () => ({ staffAccountLocked: vi.fn(async () => false) }));
vi.mock("@/lib/auth/security-log", () => ({ logSecurityEvent: vi.fn() }));

import { GET } from "@/app/api/auth/google/callback/route";
import { signPendingGoogleAuth, verifyPendingGoogleAuth } from "./pending-google-auth";

type Row = { id: string; email: string; googleId: string | null; emailVerified: boolean; password: string | null };
let users: Row[] = [];

async function callback() {
  const res = await GET(
    new NextRequest("https://casho.store/api/auth/google/callback?code=c&state=s", { headers: { cookie: "googleOAuthState=s" } }),
  );
  return res.headers.get("location");
}

beforeEach(() => {
  vi.clearAllMocks();
  users = [];
  prismaMock.user.findUnique.mockImplementation(async ({ where }: { where: Partial<Row> }) =>
    users.find((u) => (where.googleId ? u.googleId === where.googleId : u.email === where.email)) ?? null,
  );
  vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.includes("token") ? { access_token: "t" } : google)));
});

describe("Google callback", () => {
  it("links an existing account whatever the email's case", async () => {
    users = [{ id: "u1", email: "sara@shop.com", googleId: null, emailVerified: true, password: "h" }];
    expect(await callback()).toBe("https://app.casho.store/dashboard");
    expect(createUserSession).toHaveBeenCalledWith("u1");
  });

  it("goes by the Google id when the email belongs to another account", async () => {
    users = [
      { id: "other", email: "sara@shop.com", googleId: null, emailVerified: true, password: "h" },
      { id: "mine", email: "old@shop.com", googleId: "g1", emailVerified: true, password: null },
    ];
    await callback();
    expect(createUserSession).toHaveBeenCalledWith("mine");
  });

  it("never opens an account linked to a different Google identity", async () => {
    users = [{ id: "u1", email: "sara@shop.com", googleId: "someone-else", emailVerified: true, password: null }];
    expect(await callback()).toBe("https://app.casho.store/login?error=google_mismatch");
    expect(createUserSession).not.toHaveBeenCalled();
  });
});

describe("pending Google signup", () => {
  it("stops working once its signed expiry passes", () => {
    const data = { googleId: "g1", email: "sara@shop.com", name: "Sara" };
    const token = signPendingGoogleAuth(data);
    expect(verifyPendingGoogleAuth(token)).toEqual(data);
    vi.useFakeTimers({ now: Date.now() + 31 * 60 * 1000 });
    expect(verifyPendingGoogleAuth(token)).toBeNull();
    vi.useRealTimers();
  });
});
