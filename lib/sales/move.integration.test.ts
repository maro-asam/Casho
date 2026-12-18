/**
 * A customer attributed to the wrong rep, then corrected — against a real
 * Postgres (in-memory PGlite built from prisma/schema.prisma; nothing here
 * touches DATABASE_URL). The real reassignment action and commission engine run.
 */
import { spawnSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const load = (specifier: string) => import(/* @vite-ignore */ specifier);
const hasPglite = await load("@electric-sql/pglite-socket").then(
  () => true,
  () => false,
);

const state = vi.hoisted(() => ({ prisma: null as unknown as PrismaClient, adminId: "" }));

vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return state.prisma;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/actions/admin/admin-guard.actions", () => ({
  requireAdmin: async () => ({ id: state.adminId, email: "boss@casho.store", role: "SUPER_ADMIN" }),
}));
vi.mock("@/lib/sales/notify", () => ({
  queueCommissionNotices: () => {},
  queuePayoutNotice: () => {},
  queueWithdrawalRejectedNotice: () => {},
}));

const { assignCustomerToSalesRepAction, updateCommissionStatusAction, setSalesRepStatusAction } = await import("@/actions/admin/sales.actions");
const { getPayableItems } = await import("./queries");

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

  const admin = await state.prisma.user.create({ data: { email: "boss@casho.store", role: "SUPER_ADMIN" } });
  state.adminId = admin.id;
  await state.prisma.salesCommissionRule.create({
    data: {
      starterRateBps: 1700,
      growthRateBps: 2000,
      proRateBps: 2200,
      starterMaxPosition: 10,
      growthMaxPosition: 20,
      renewalRateBps: 600,
      eligibilityMonths: 6,
      effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    },
  });
});

afterAll(async () => {
  await stop?.();
});

let seq = 0;
async function newRep(name: string) {
  seq++;
  const user = await state.prisma.user.create({ data: { email: `${name}${seq}@casho.store`, name, role: "SALES" } });
  return (await state.prisma.salesRep.create({ data: { userId: user.id } })).id;
}

/** A merchant with a store that paid each amount (piasters) on the given day. */
async function payingCustomer(payments: [string, number][]) {
  seq++;
  const user = await state.prisma.user.create({ data: { email: `heba${seq}@shop.com`, createdAt: new Date("2026-10-01T10:00:00Z") } });
  const store = await state.prisma.store.create({ data: { name: `Heba ${seq}`, slug: `heba-${seq}`, userId: user.id } });
  for (const [day, amount] of payments) {
    await state.prisma.balanceTransaction.create({
      data: { storeId: store.id, type: "SUBSCRIPTION_CHARGE", amount: -amount, balanceBefore: amount, balanceAfter: 0, createdAt: new Date(`${day}T12:00:00Z`) },
    });
  }
  return user.id;
}

const assign = (customerUserId: string, toSalesRepId: string, creditFrom: string, moveEarned = false) =>
  assignCustomerToSalesRepAction({ customerUserId, toSalesRepId, creditFrom, moveEarned, reason: "تصحيح نسب العميل" });

const commissionsOf = (customerUserId: string) =>
  state.prisma.salesCommission.findMany({ where: { customerUserId }, orderBy: { paymentAt: "asc" } });
const payable = async (salesRepId: string) => (await getPayableItems(state.prisma, salesRepId)).total;

describe.skipIf(!hasPglite)("moving a mistaken rep's commissions", () => {
  let madona = "";
  let mehrael = "";
  beforeEach(async () => {
    madona = await newRep("madona");
    mehrael = await newRep("mehrael");
  });

  it("without the switch, the wrong rep keeps the commission (the old behavior)", async () => {
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    expect((await assign(heba, madona, "2026-11-01")).success).toBe(true);
    expect((await assign(heba, mehrael, "2026-11-01")).success).toBe(true);

    const [c] = await commissionsOf(heba);
    expect(c).toMatchObject({ salesRepId: madona, kind: "ACQUISITION", amount: 8_500 });
    expect(await payable(mehrael)).toBe(0);
  });

  it("moves an unpaid commission to the right rep", async () => {
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    await assign(heba, madona, "2026-11-01");
    expect(await payable(madona)).toBe(8_500);

    const res = await assign(heba, mehrael, "2026-11-01", true);
    expect(res).toMatchObject({ success: true });
    expect(res.message).toContain("اتنقل للمندوب 1 عمولة");

    const all = await commissionsOf(heba);
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ salesRepId: mehrael, kind: "ACQUISITION", status: "APPROVED", amount: 8_500, customerPosition: 1 });
    expect(await payable(madona)).toBe(0);
    expect(await payable(mehrael)).toBe(8_500);
    expect(await state.prisma.salesAuditLog.count({ where: { action: "commission_moved", entityId: all[0].id } })).toBe(1);

    // Running it again moves nothing more.
    const again = await assign(heba, mehrael, "2026-11-01", true);
    expect(again.message).toContain("مكانش فيه عمولات عند مندوب تاني");
    expect(await payable(mehrael)).toBe(8_500);
  });

  it("works when the customer already sits with the right rep (moved earlier, commission left behind)", async () => {
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    await assign(heba, madona, "2026-11-01");
    await assign(heba, mehrael, "2026-11-01"); // the earlier fix that left the commission behind

    const res = await assign(heba, mehrael, "2026-11-01", true);
    expect(res.success).toBe(true);
    expect((await commissionsOf(heba))[0].salesRepId).toBe(mehrael);
    expect(await payable(madona)).toBe(0);
    expect(await payable(mehrael)).toBe(8_500);
  });

  it("an already paid-out commission: deduction for the wrong rep, bonus for the right one", async () => {
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    await assign(heba, madona, "2026-11-01");
    const [c] = await commissionsOf(heba);
    const payout = await state.prisma.salesPayout.create({
      data: { salesRepId: madona, amount: c.amount, paidAt: new Date(), method: "wallet", recordedById: state.adminId },
    });
    await state.prisma.salesCommission.update({ where: { id: c.id }, data: { status: "PAID", payoutId: payout.id } });
    expect(await payable(madona)).toBe(0);

    const res = await assign(heba, mehrael, "2026-11-01", true);
    expect(res.message).toContain("1 منهم كانت اتصرفت");

    // History stays as it happened; the money is settled on the next payouts.
    expect((await commissionsOf(heba))[0]).toMatchObject({ salesRepId: madona, status: "PAID" });
    expect(await payable(madona)).toBe(-8_500);
    expect(await payable(mehrael)).toBe(8_500);
  });

  it("only moves payments from the chosen date — earlier ones stay with the rep who had the customer then", async () => {
    const heba = await payingCustomer([
      ["2026-10-05", 50_000],
      ["2026-11-05", 50_000],
    ]);
    await assign(heba, madona, "2026-10-01");
    const before = await commissionsOf(heba);
    expect(before.map((c) => [c.kind, c.amount])).toEqual([
      ["ACQUISITION", 8_500],
      ["RENEWAL", 3_000],
    ]);

    await assign(heba, mehrael, "2026-11-01", true);
    const after = await commissionsOf(heba);
    expect(after.map((c) => [c.kind, c.salesRepId])).toEqual([
      ["ACQUISITION", madona],
      ["RENEWAL", mehrael],
    ]);
    expect(await payable(madona)).toBe(8_500);
    expect(await payable(mehrael)).toBe(3_000);
  });

  it("works the rate out again for the right rep's tier", async () => {
    // Mehrael already has 10 eligible customers, so Heba is her 11th → Growth (20%), not Madona's Starter 17%.
    for (let i = 0; i < 10; i++) {
      const other = await payingCustomer([["2026-11-02", 10_000]]);
      await assign(other, mehrael, "2026-11-01");
    }
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    await assign(heba, madona, "2026-11-01");
    expect((await commissionsOf(heba))[0]).toMatchObject({ rateBps: 1700, amount: 8_500 });

    await assign(heba, mehrael, "2026-11-01", true);
    expect((await commissionsOf(heba))[0]).toMatchObject({ salesRepId: mehrael, rateBps: 2000, amount: 10_000, tier: "GROWTH", customerPosition: 11 });
  });

  it("a commission canceled by mistake comes back, then moves to the right rep", async () => {
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    await assign(heba, madona, "2026-11-01");
    const [c] = await commissionsOf(heba);
    await updateCommissionStatusAction({ commissionId: c.id, action: "reverse", reason: "اتنسب غلط لمادونا" });
    expect(await payable(madona)).toBe(0);

    // A canceled commission is never moved and the payment can't earn a new one.
    await assign(heba, mehrael, "2026-11-01", true);
    expect(await payable(mehrael)).toBe(0);

    const back = await updateCommissionStatusAction({ commissionId: c.id, action: "reinstate", reason: "الإلغاء كان غلط" });
    expect(back).toMatchObject({ success: true });
    expect((await commissionsOf(heba))[0]).toMatchObject({ status: "APPROVED", salesRepId: madona });

    await assign(heba, mehrael, "2026-11-01", true);
    expect((await commissionsOf(heba))[0]).toMatchObject({ status: "APPROVED", salesRepId: mehrael });
    expect(await payable(madona)).toBe(0);
    expect(await payable(mehrael)).toBe(8_500);
  });

  it("reinstating for a disabled rep puts the commission on hold", async () => {
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    await assign(heba, madona, "2026-11-01");
    const [c] = await commissionsOf(heba);
    await updateCommissionStatusAction({ commissionId: c.id, action: "reverse", reason: "مراجعة العمولة" });
    await setSalesRepStatusAction({ salesRepId: madona, status: "DISABLED", reason: "ساب الشغل" });

    await updateCommissionStatusAction({ commissionId: c.id, action: "reinstate", reason: "الإلغاء كان غلط" });
    expect((await commissionsOf(heba))[0].status).toBe("ON_HOLD");
  });

  it("needs a start date", async () => {
    const heba = await payingCustomer([["2026-11-05", 50_000]]);
    const res = await assign(heba, mehrael, "", true);
    expect(res.success).toBe(false);
    expect(res.fieldErrors?.creditFrom).toBeTruthy();
  });
});
