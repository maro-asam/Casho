/**
 * Kashier top-ups against a real Postgres (in-memory PGlite built from
 * prisma/schema.prisma — nothing here touches DATABASE_URL) with Kashier's API
 * stubbed: a top-up is credited only on Kashier's word, exactly once, never for
 * the wrong amount, and a page nobody paid is closed.
 */
import { spawnSync } from "node:child_process";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const load = (specifier: string) => import(/* @vite-ignore */ specifier);
const hasPglite = await load("@electric-sql/pglite-socket").then(
  () => true,
  () => false,
);

const state = vi.hoisted(() => ({ prisma: null as unknown as PrismaClient, renewals: [] as string[] }));

vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return state.prisma;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/billing/renewal", () => ({ renewIfDue: async (storeId: string) => void state.renewals.push(storeId) }));
vi.mock("@/lib/notifications/in-app", () => ({ createNotification: async () => {}, formatPiastersAsEgp: (n: number) => `${n / 100} EGP` }));

const { confirmKashierTopup, sweepKashierTopups } = await import("./kashier-topup");
const { proofFromWebhook } = await import("@/lib/kashier");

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
});

afterAll(async () => {
  await stop?.();
});

beforeEach(() => {
  vi.stubEnv("KASHIER_MERCHANT_ID", "MID-1-2");
  vi.stubEnv("KASHIER_PAYMENT_API_KEY", "pay-key");
  vi.stubEnv("KASHIER_SECRET_KEY", "ksk_test_secret");
  state.renewals = [];
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Kashier's answer about any session, as GET /v3/payment/sessions/:id/payment gives it. */
function kashierSays(data: Record<string, unknown> | "down") {
  const fetchMock = vi.fn(async () => (data === "down" ? new Response("oops", { status: 503 }) : Response.json({ message: "success", data })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

let seq = 0;
async function newTopup(amount = 25000, extra: { checkoutId?: string | null; createdAt?: Date } = {}) {
  const p = state.prisma;
  seq++;
  const user = await p.user.create({ data: { email: `m${seq}@shop.com` } });
  const store = await p.store.create({ data: { name: `S${seq}`, slug: `s-${seq}`, userId: user.id, balance: 1000 } });
  const topup = await p.topupRequest.create({
    data: { storeId: store.id, amount, method: "KASHIER", checkoutId: extra.checkoutId === undefined ? `sess_${seq}` : extra.checkoutId, ...(extra.createdAt && { createdAt: extra.createdAt }) },
  });
  return { storeId: store.id, topupId: topup.id };
}

const balanceOf = async (storeId: string) => (await state.prisma.store.findUniqueOrThrow({ where: { id: storeId } })).balance;
const ledger = (storeId: string) => state.prisma.balanceTransaction.findMany({ where: { storeId } });

describe.skipIf(!hasPglite)("Kashier top-ups", () => {
  it("credits a paid session once, however many callbacks land", async () => {
    const { storeId, topupId } = await newTopup();
    kashierSays({ status: "PAID", amount: "250.00", currency: "EGP", merchantOrderId: topupId, orderId: "ko-1" });

    expect(await confirmKashierTopup(topupId)).toBe("success");
    expect(await confirmKashierTopup(topupId)).toBe("success");
    await Promise.all([confirmKashierTopup(topupId), confirmKashierTopup(topupId)]);

    expect(await balanceOf(storeId)).toBe(1000 + 25000);
    const rows = await ledger(storeId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ type: "TOPUP", amount: 25000, reference: topupId });
    expect(await state.prisma.topupRequest.findUniqueOrThrow({ where: { id: topupId } })).toMatchObject({ status: "APPROVED", transferRef: "ko-1" });
    expect(state.renewals).toEqual([storeId]);
  });

  it("refuses a payment for another amount", async () => {
    const { storeId, topupId } = await newTopup(25000);
    kashierSays({ status: "PAID", amount: "10.00", currency: "EGP", merchantOrderId: topupId });
    expect(await confirmKashierTopup(topupId)).toBe("invalid");
    expect(await balanceOf(storeId)).toBe(1000);
  });

  it("ignores a session that belongs to another top-up", async () => {
    const { storeId, topupId } = await newTopup();
    kashierSays({ status: "PAID", amount: "250.00", currency: "EGP", merchantOrderId: "someone-else" });
    expect(await confirmKashierTopup(topupId)).toBe("invalid");
    expect(await balanceOf(storeId)).toBe(1000);
  });

  it("waits while the page is open, credits once it's paid", async () => {
    const { storeId, topupId } = await newTopup();
    kashierSays({ status: "OPENED", amount: "250.00", orderId: "NA" });
    expect(await confirmKashierTopup(topupId)).toBe("pending");
    expect(await balanceOf(storeId)).toBe(1000);

    kashierSays({ status: "PAID", amount: "250.00", currency: "EGP", merchantOrderId: topupId });
    expect(await confirmKashierTopup(topupId)).toBe("success");
    expect(await balanceOf(storeId)).toBe(26000);
  });

  it("trusts a signed webhook when Kashier's API is down", async () => {
    const { storeId, topupId } = await newTopup();
    kashierSays("down");
    const signed = proofFromWebhook({ merchantOrderId: topupId, status: "SUCCESS", amount: 250, currency: "EGP", transactionId: "TX-7" });
    expect(await confirmKashierTopup(topupId, signed)).toBe("success");
    expect(await balanceOf(storeId)).toBe(26000);
  });

  it("does nothing on its own word when Kashier can't be asked and nothing is signed", async () => {
    const { storeId, topupId } = await newTopup();
    kashierSays("down");
    expect(await confirmKashierTopup(topupId)).toBe("invalid");
    expect(await balanceOf(storeId)).toBe(1000);
  });

  it("a declined attempt rejects it, a later success still credits", async () => {
    const { storeId, topupId } = await newTopup();
    kashierSays({ status: "FAILED", amount: "250.00", merchantOrderId: topupId });
    expect(await confirmKashierTopup(topupId)).toBe("failed");
    expect(await state.prisma.topupRequest.findUniqueOrThrow({ where: { id: topupId } })).toMatchObject({ status: "REJECTED", note: "فشل الدفع عبر Kashier" });

    kashierSays({ status: "PAID", amount: "250.00", currency: "EGP", merchantOrderId: topupId });
    expect(await confirmKashierTopup(topupId)).toBe("success");
    expect(await balanceOf(storeId)).toBe(26000);
  });

  it("closes a page nobody paid once it has expired", async () => {
    const fresh = await newTopup();
    const old = await newTopup(25000, { createdAt: new Date(Date.now() - 2 * 3600_000) });
    kashierSays({ status: "CREATED", amount: "250.00" });

    expect(await confirmKashierTopup(fresh.topupId)).toBe("pending");
    expect(await confirmKashierTopup(old.topupId)).toBe("failed");
    expect(await state.prisma.topupRequest.findUniqueOrThrow({ where: { id: old.topupId } })).toMatchObject({
      status: "REJECTED",
      note: "صفحة دفع Kashier انتهت من غير دفع",
    });
  });

  it("never touches a manual transfer", async () => {
    const { storeId, topupId } = await newTopup();
    await state.prisma.topupRequest.update({ where: { id: topupId }, data: { method: "INSTAPAY" } });
    kashierSays({ status: "PAID", amount: "250.00", currency: "EGP", merchantOrderId: topupId });
    expect(await confirmKashierTopup(topupId)).toBe("invalid");
    expect(await balanceOf(storeId)).toBe(1000);
  });

  it("the hourly sweep credits what the callbacks missed", async () => {
    await state.prisma.topupRequest.updateMany({ where: { status: "PENDING" }, data: { status: "REJECTED" } });
    const missed = await newTopup(25000, { createdAt: new Date(Date.now() - 20 * 60_000) });
    const tooNew = await newTopup(25000);
    const noSession = await newTopup(25000, { checkoutId: null, createdAt: new Date(Date.now() - 20 * 60_000) });
    const fetchMock = vi.fn(async (url: string) => {
      const sessionId = /sessions\/([^/]+)\/payment/.exec(url)?.[1];
      const topup = await state.prisma.topupRequest.findFirstOrThrow({ where: { checkoutId: sessionId } });
      return Response.json({ data: { status: "PAID", amount: "250.00", currency: "EGP", merchantOrderId: topup.id } });
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await sweepKashierTopups()).toEqual({ checked: 1, credited: 1, closed: 0 });
    expect(await balanceOf(missed.storeId)).toBe(26000);
    expect(await balanceOf(tooNew.storeId)).toBe(1000);
    expect(await balanceOf(noSession.storeId)).toBe(1000);
  });

  it("stays off without Kashier keys", async () => {
    vi.stubEnv("KASHIER_SECRET_KEY", "");
    expect(await sweepKashierTopups()).toEqual({ checked: 0, credited: 0, closed: 0 });
  });
});

