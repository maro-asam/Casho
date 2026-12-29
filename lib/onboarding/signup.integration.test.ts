/** Both signups save why the merchant needs Casho, on an in-memory PGlite Postgres. */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { hasPglite, startPglite } from "@/lib/testing/pglite";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const state = vi.hoisted(() => ({ prisma: null as unknown as PrismaClient, google: { googleId: "g1", email: "g1@gmail.com", name: "Mona" } }));

vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return state.prisma;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, unstable_cache: <T,>(fn: T) => fn }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === "pending" ? { value: "token" } : undefined), set: () => {}, delete: () => {} }),
  headers: async () => new Map<string, string>(),
}));
vi.mock("@/lib/auth/pending-google-auth", () => ({
  PENDING_GOOGLE_COOKIE: "pending",
  pendingGoogleCookieDelete: () => "pending",
  verifyPendingGoogleAuth: () => state.google,
}));
vi.mock("@/lib/auth/session", () => ({ createUserSession: async () => {}, getCurrentSession: async () => null }));
vi.mock("@/lib/auth/email-verification", () => ({ sendVerificationCode: async () => {} }));
vi.mock("@/actions/tracking/tracking.actions", () => ({ TrackStoreRegistrationAction: async () => {} }));

const { RegisterAction } = await import("@/actions/auth/register.actions");
const { RegisterGoogleAction } = await import("@/actions/auth/register-google.actions");

let stop: (() => Promise<void>) | null = null;
beforeAll(async () => {
  if (!hasPglite) return;
  const db = await startPglite();
  state.prisma = db.prisma;
  stop = db.stop;
  await db.prisma.plan.create({ data: { key: "PLATINUM", slug: "scale", name: "Scale", monthlyPrice: 70_000, yearlyPrice: 700_000, sortOrder: 3 } });
});
afterAll(async () => {
  await stop?.();
});

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ storeName: "Bayt Store", country: "مصر", businessType: "ملابس وأزياء", ...fields })) fd.set(k, v);
  return fd;
}
const saved = (email: string) => state.prisma.user.findUnique({ where: { email }, select: { signupNeed: true, currentPlatform: true, businessType: true } });

describe.skipIf(!hasPglite)("signup need", () => {
  const account = { name: "Mona Ali", email: "mona@example.com", phoneNumber: "01012345678", password: "secret123", confirmPassword: "secret123" };

  it("email signup: refused without an answer, then saved", async () => {
    expect((await RegisterAction(null, form(account))).fieldErrors).toMatchObject({ signupNeed: expect.any(String) });
    expect((await RegisterAction(null, form({ ...account, signupNeed: "MIGRATING" }))).fieldErrors).toMatchObject({ currentPlatform: expect.any(String) });
    expect(await saved(account.email)).toBeNull();

    expect(await RegisterAction(null, form({ ...account, signupNeed: "MIGRATING", currentPlatform: "SHOPIFY" }))).toMatchObject({ success: true });
    expect(await saved(account.email)).toMatchObject({ signupNeed: "MIGRATING", currentPlatform: "SHOPIFY", businessType: "ملابس وأزياء" });
  });

  it("Google signup: saved, with a stray platform dropped", async () => {
    const phone = { phoneNumber: "01112345678" };
    expect((await RegisterGoogleAction(null, form(phone))).fieldErrors).toMatchObject({ signupNeed: expect.any(String) });
    expect(await RegisterGoogleAction(null, form({ ...phone, signupNeed: "PHYSICAL_SHOP", currentPlatform: "SHOPIFY" }))).toMatchObject({ success: true });
    expect(await saved(state.google.email)).toMatchObject({ signupNeed: "PHYSICAL_SHOP", currentPlatform: null });
  });
});
