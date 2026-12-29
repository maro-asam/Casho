/**
 * The plan a merchant sees is the plan they pay for: onboarding, plan changes,
 * trial access and the charge itself, on an in-memory PGlite Postgres built
 * from prisma/schema.prisma (nothing here touches DATABASE_URL).
 */
import { spawnSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const load = (specifier: string) => import(/* @vite-ignore */ specifier);
const hasPglite = await load("@electric-sql/pglite-socket").then(
  () => true,
  () => false,
);

const state = vi.hoisted(() => ({ prisma: null as unknown as PrismaClient, userId: "" }));

vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return state.prisma;
  },
}));
vi.mock("@/actions/auth/require-user-id.actions", () => ({ requireUserId: async () => state.userId }));
// As in a server action: no createContext (the i18n runtime then stays out of React context), and no per-request cache.
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), createContext: undefined, cache: <T,>(fn: T) => fn }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, unstable_cache: <T,>(fn: T) => fn }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
  headers: async () => new Map<string, string>(),
}));
vi.mock("@/lib/notifications/email/deliver", () => ({
  inBackground: () => {},
  deliver: async () => true,
  dashboardUrl: (p: string) => p,
  sentWithin: async () => false,
}));
vi.mock("@/lib/i18n/dashboard/context", () => ({ LocaleContext: undefined }));
vi.mock("@/lib/i18n/storefront/context", () => ({ StoreLocaleContext: undefined, StoreCurrencyContext: undefined }));
vi.mock("@/lib/sse/sse-manager", () => ({ broadcastToUser: () => {} }));

const { CompleteOnboardingAction } = await import("@/actions/onboarding/onboarding.actions");
const { ConfirmPlanChangeAction, PreviewPlanChangeAction } = await import("@/actions/subscription/change-plan.actions");
const { checkLimit, hasFeature } = await import("@/lib/entitlements");
const { getRenewalQuote, renewIfDue } = await import("./renewal");

const DAY = 86_400_000;
const PRICES = { SILVER: [30_000, 300_000], GOLD: [50_000, 500_000], PLATINUM: [70_000, 700_000] } as const;
type Key = keyof typeof PRICES;
const plans = {} as Record<Key, string>;

let stop: (() => Promise<void>) | null = null;

beforeAll(async () => {
  if (!hasPglite) return;
  const ddl = spawnSync("npx", ["prisma", "migrate", "diff", "--from-empty", "--to-schema", "prisma/schema.prisma", "--script"], { encoding: "utf8" });
  if (ddl.status !== 0) throw new Error(ddl.stderr);
  const sql = ddl.stdout
    .split("\n")
    .filter((l) => !l.startsWith("Loaded Prisma config"))
    .join("\n");

  const { PGlite } = await load("@electric-sql/pglite");
  const { PGLiteSocketServer } = await load("@electric-sql/pglite-socket");
  const pg = await import("pg");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("@prisma/client");
  const db = await PGlite.create();
  await db.exec(sql);
  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1" });
  await server.start();
  const pool = new pg.default.Pool({ connectionString: `postgresql://postgres:postgres@${server.getServerConn()}/postgres`, max: 1 });
  pool.on("error", () => {});
  state.prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  stop = async () => {
    await state.prisma.$disconnect();
    await pool.end();
    await server.stop();
    await db.close();
  };

  const p = state.prisma;
  const pos = await p.feature.create({ data: { key: "pos", name: "POS", type: "BOOLEAN" } });
  const coupons = await p.feature.create({ data: { key: "discount_codes", name: "Coupons", type: "NUMERIC_LIMIT" } });
  for (const [i, key] of (Object.keys(PRICES) as Key[]).entries()) {
    const plan = await p.plan.create({
      data: { key, slug: { SILVER: "starter", GOLD: "growth", PLATINUM: "scale" }[key], name: key, monthlyPrice: PRICES[key][0], yearlyPrice: PRICES[key][1], sortOrder: i + 1 },
    });
    plans[key] = plan.id;
    await p.planFeature.createMany({
      data: [
        { planId: plan.id, featureId: pos.id, enabled: key === "PLATINUM" },
        { planId: plan.id, featureId: coupons.id, enabled: true, limitValue: key === "PLATINUM" ? null : 3, isUnlimited: key === "PLATINUM" },
      ],
    });
  }
});

afterAll(async () => {
  await stop?.();
});

let seq = 0;
/** A store exactly as signup creates it, and its owner signed in. */
async function signup(over: Record<string, unknown> = {}) {
  const now = new Date();
  const end = new Date(now.getTime() + 3 * DAY);
  const user = await state.prisma.user.create({ data: { email: `m${++seq}@shop.com` } });
  state.userId = user.id;
  return state.prisma.store.create({
    data: {
      name: `S${seq}`,
      slug: `s-${seq}`,
      userId: user.id,
      subscriptionStatus: "ACTIVE",
      subscriptionEndsAt: end,
      trialStartDate: now,
      trialEndDate: end,
      balance: 0,
      planSelected: false,
      planId: plans.PLATINUM,
      monthlyPrice: PRICES.SILVER[0],
      ...over,
    },
  });
}

/** Moves the store past its trial without waiting three days. */
const endTrial = (id: string) => {
  const past = new Date(Date.now() - 60_000);
  return state.prisma.store.update({ where: { id }, data: { trialEndDate: past, subscriptionEndsAt: past } });
};

const SETUP = {
  themeId: "default",
  storeLanguage: "ar" as const,
  cashOnDelivery: true,
  shippingPrice: 50,
  start: "empty" as const,
};

const read = (id: string) => state.prisma.store.findUniqueOrThrow({ where: { id }, include: { plan: true } });
const chargesOf = (storeId: string) => state.prisma.balanceTransaction.findMany({ where: { storeId, type: "SUBSCRIPTION_CHARGE" } });

describe.skipIf(!hasPglite)("price shown = price charged", () => {
  it("activates a store that tops up exactly what its screens ask for after onboarding", async () => {
    const { id } = await signup();
    expect(await CompleteOnboardingAction(SETUP)).toMatchObject({ success: true });

    const store = await read(id);
    const shown = store.monthlyPrice;
    expect((await getRenewalQuote(store)).price).toBe(shown);

    await state.prisma.store.update({ where: { id }, data: { balance: shown } });
    expect(await renewIfDue(id, { now: new Date(Date.now() + 4 * DAY) })).toBe("renewed");
    expect((await chargesOf(id)).map((c) => c.amount)).toEqual([-shown]);
  });

  for (const key of Object.keys(PRICES) as Key[]) {
    for (const [i, cycle] of (["MONTHLY", "YEARLY"] as const).entries()) {
      it(`${key} ${cycle}: the amount shown activates that plan, for that amount`, async () => {
        const { id } = await signup();
        expect(await ConfirmPlanChangeAction(plans[key], cycle)).toMatchObject({ success: true });
        const chosen = await read(id);
        expect(chosen).toMatchObject({ planId: plans[key], planSelected: true, billingCycle: cycle, monthlyPrice: PRICES[key][i], balance: 0 });
        const shown = (await getRenewalQuote(chosen)).price;
        expect(shown).toBe(PRICES[key][i]);

        await endTrial(id);
        expect(await renewIfDue(id)).toBe("past_due");
        await state.prisma.store.update({ where: { id }, data: { balance: shown } });
        expect(await renewIfDue(id, { includeInactive: true, payTrial: true })).toBe("renewed");
        expect(await read(id)).toMatchObject({ subscriptionStatus: "ACTIVE", planId: plans[key], balance: 0 });
        expect((await chargesOf(id)).map((c) => c.amount)).toEqual([-shown]);
      });
    }
  }

  it("charges the entry plan when nothing was chosen, and says so", async () => {
    const { id } = await signup();
    const quote = await getRenewalQuote(await read(id));
    expect(quote).toMatchObject({ price: PRICES.SILVER[0], plan: { key: "SILVER" } });
  });

  it("choosing Scale on the trial's Scale plan is saved as a choice", async () => {
    const { id } = await signup();
    await ConfirmPlanChangeAction(plans.PLATINUM, "MONTHLY");
    expect(await read(id)).toMatchObject({ planSelected: true, monthlyPrice: PRICES.PLATINUM[0] });
    expect(await state.prisma.planAuditLog.findMany({ where: { storeId: id } })).toMatchObject([{ action: "subscription_selected" }]);
  });

  it("a closed store's choice leaves a trail even before it pays", async () => {
    const { id } = await signup({ subscriptionStatus: "PAST_DUE" });
    await endTrial(id);
    expect(await ConfirmPlanChangeAction(plans.GOLD, "YEARLY")).toMatchObject({ success: true, shortfall: PRICES.GOLD[1] });
    expect(await state.prisma.planAuditLog.count({ where: { storeId: id, action: "subscription_selected" } })).toBe(1);
  });
});

describe.skipIf(!hasPglite)("the trial opens everything", () => {
  it("Starter chosen: Scale features until the trial ends, Starter's after", async () => {
    const { id } = await signup();
    await ConfirmPlanChangeAction(plans.SILVER, "MONTHLY");
    expect(await hasFeature(id, "pos")).toBe(true);
    expect(await checkLimit(id, "discount_codes")).toMatchObject({ allowed: true, isUnlimited: true });

    await endTrial(id);
    expect(await hasFeature(id, "pos")).toBe(false);
    expect(await checkLimit(id, "discount_codes")).toMatchObject({ limit: 3, isUnlimited: false });
  });

  it("paid on day 1: still everything until the trial ends", async () => {
    const { id } = await signup();
    await ConfirmPlanChangeAction(plans.SILVER, "MONTHLY");
    const before = await read(id);
    await state.prisma.store.update({ where: { id }, data: { balance: PRICES.SILVER[0] } });
    expect(await renewIfDue(id, { payTrial: true })).toBe("renewed");
    const paid = await read(id);
    expect(paid.trialEndDate).toEqual(before.trialEndDate);
    expect(paid.subscriptionEndsAt!.getTime()).toBeGreaterThan(before.subscriptionEndsAt!.getTime());
    expect(await hasFeature(id, "pos")).toBe(true);

    await state.prisma.store.update({ where: { id }, data: { trialEndDate: new Date(Date.now() - 1000) } });
    expect(await hasFeature(id, "pos")).toBe(false);
  });

  it("the change dialog compares with what's open now, and charges nothing", async () => {
    await signup();
    await ConfirmPlanChangeAction(plans.SILVER, "MONTHLY");
    const res = await PreviewPlanChangeAction(plans.GOLD, "MONTHLY");
    if (!res.success) throw new Error(res.message);
    expect(res.preview.featuresGained).toEqual([]);
    expect(res.preview.featuresLost.map((f) => f.key)).toEqual(["pos"]);
    expect(res.quote).toMatchObject({ mode: "trial", charge: 0 });
    expect(res.trialEndsAt).toBeInstanceOf(Date);
  });
});
