/**
 * The POS against a real Postgres (in-memory PGlite built from the schema): the
 * barcode lookup, selling, refunds that follow what the customer paid, returns
 * that can't give the same pieces back twice, and the drawer count.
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

const state = vi.hoisted(() => ({
  prisma: null as unknown as PrismaClient,
  userId: null as string | null,
  picked: null as string | null,
}));

vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return state.prisma;
  },
}));
vi.mock("@/lib/auth/session", () => ({
  getCurrentSession: async () => (state.userId ? { user: { id: state.userId } } : null),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "activeStore" && state.picked ? { value: state.picked } : undefined),
    set: () => {},
  }),
  headers: async () => new Map<string, string>(),
}));
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), cache: <T,>(fn: T) => fn }));
vi.mock("next/cache", () => ({
  revalidatePath: () => {},
  revalidateTag: () => {},
  unstable_cache: <T,>(fn: T) => fn,
}));
vi.mock("@/lib/notifications/email/deliver", () => ({
  inBackground: () => {},
  deliver: async () => true,
  dashboardUrl: (p: string) => p,
  sentWithin: async () => false,
}));
vi.mock("@/lib/sse/sse-manager", () => ({ broadcastToUser: () => {} }));
vi.mock("@/lib/entitlements", async (original) => ({
  ...(await original<typeof import("@/lib/entitlements")>()),
  assertCanUse: async () => {},
}));
vi.mock("@/lib/notifications/email/store-alerts", () => ({ queueLowStockEmails: () => {} }));

type Servers = { stop: () => Promise<void> };
let servers: Servers | null = null;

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
  await db.exec(`
    CREATE UNIQUE INDEX "Branch_one_default_per_store" ON "Branch"("storeId") WHERE "isDefault";
    CREATE UNIQUE INDEX "BranchInventory_branch_product_no_variant_key" ON "BranchInventory"("branchId", "productId") WHERE "variantId" IS NULL;
  `);
  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1" });
  await server.start();
  const pool = new pg.default.Pool({ connectionString: `postgresql://postgres:postgres@${server.getServerConn()}/postgres`, max: 1 });
  pool.on("error", () => {});
  state.prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  servers = {
    stop: async () => {
      await state.prisma.$disconnect();
      await pool.end();
      await server.stop();
      await db.close();
    },
  };
});

afterAll(async () => {
  await servers?.stop();
});

const ids = { owner: "", store: "", main: "", tote: "", tee: "", imported: "", order: "", online: "" };
const as = (userId: string | null) => {
  state.userId = userId;
  state.picked = null;
};

async function seed() {
  const p = state.prisma;
  const owner = await p.user.create({ data: { email: "pos-owner@example.com", name: "Owner" } });
  const store = await p.store.create({ data: { name: "Shop", slug: "pos-shop", userId: owner.id, subscriptionStatus: "ACTIVE", balance: 0 } });
  const main = await p.branch.create({ data: { storeId: store.id, name: "Main", isDefault: true } });
  const category = await p.category.create({ data: { name: "All", slug: "all-pos", storeId: store.id } });
  const make = async (name: string, price: number, extra: { barcode?: string; sku?: string }) => {
    const product = await p.product.create({ data: { name, slug: `${name}-pos`, price, stock: 10, storeId: store.id, categoryId: category.id, ...extra } });
    await p.branchInventory.create({ data: { storeId: store.id, branchId: main.id, productId: product.id, quantity: 10 } });
    return product;
  };
  const tote = await make("tote", 50, { barcode: "6223000000001" });
  const tee = await make("tee", 100, { sku: "TEE-S" });
  // Imported from Shopify: the barcode lives on the variant.
  const imported = await make("imported", 80, {});
  await p.productVariant.create({ data: { storeId: store.id, productId: imported.id, name: "M", barcode: "5901234123457", attributes: {} } });
  Object.assign(ids, { owner: owner.id, store: store.id, main: main.id, tote: tote.id, tee: tee.id, imported: imported.id });
}

const line = (productId: string, price: number, quantity: number) => ({ productId, name: productId, price, costPrice: 0, quantity, discountAmount: 0 });

describe.skipIf(!hasPglite)("POS: barcodes, sales, returns and the drawer (in-memory Postgres)", () => {
  it("seeds", async () => {
    await seed();
    as(ids.owner);
  });

  it("finds a product by barcode or SKU, however the scanner typed it", async () => {
    const { FindProductByBarcodeAction } = await import("@/actions/pos/pos.actions");
    expect((await FindProductByBarcodeAction("  6223000000001\n"))?.id).toBe(ids.tote);
    expect((await FindProductByBarcodeAction("٦٢٢٣٠٠٠٠٠٠٠٠١"))?.id).toBe(ids.tote);
    expect((await FindProductByBarcodeAction("tee-s"))?.id).toBe(ids.tee);
    // "tee-s" typed on an Arabic keyboard.
    expect((await FindProductByBarcodeAction("فثث-س"))?.id).toBe(ids.tee);
    // A variant's barcode finds its product, with the branch's stock.
    const imported = await FindProductByBarcodeAction("5901234123457");
    expect(imported).toMatchObject({ id: ids.imported, stock: 10 });
    expect(await FindProductByBarcodeAction("000")).toBeNull();
  });

  it("refuses to sell without a shift, with a message the cashier can read", async () => {
    const { CompletePOSSaleAction } = await import("@/actions/pos/pos.actions");
    const res = await CompletePOSSaleAction({ cartItems: [line(ids.tote, 5000, 1)], invoiceDiscount: null, payments: [{ paymentMethod: "cash", amount: 5000 }] });
    expect(res).toEqual({ ok: false, error: "افتح وردية الأول عشان تقدر تبيع" });
  });

  it("sells with an invoice discount and refuses a stale price or an overpaid card", async () => {
    const { OpenShiftAction } = await import("@/actions/pos/shift.actions");
    const { CompletePOSSaleAction } = await import("@/actions/pos/pos.actions");
    expect((await OpenShiftAction(100)).ok).toBe(true);

    const stale = await CompletePOSSaleAction({ cartItems: [line(ids.tote, 4000, 1)], invoiceDiscount: null, payments: [{ paymentMethod: "cash", amount: 4000 }] });
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.error).toContain("اتغير");

    const overCard = await CompletePOSSaleAction({ cartItems: [line(ids.tote, 5000, 1)], invoiceDiscount: null, payments: [{ paymentMethod: "card", amount: 9000 }] });
    expect(overCard).toMatchObject({ ok: false });

    // 2 totes (100) + a tee (100), 20% off the invoice: 160.
    const sale = await CompletePOSSaleAction({
      cartItems: [line(ids.tote, 5000, 2), line(ids.tee, 10000, 1)],
      invoiceDiscount: { type: "percentage", value: 20 },
      payments: [{ paymentMethod: "cash", amount: 16000 }],
    });
    expect(sale).toMatchObject({ ok: true, data: { total: 16000 } });
    if (!sale.ok) return;
    ids.order = sale.data.orderId;
    const stock = await state.prisma.branchInventory.findFirstOrThrow({ where: { branchId: ids.main, productId: ids.tote, variantId: null } });
    expect(stock.quantity).toBe(8);
  });

  it("finds the sale by the receipt number and refunds what was paid, not the sticker price", async () => {
    const { GetOrderForReturnAction } = await import("@/actions/pos/returns.actions");
    const res = await GetOrderForReturnAction(`#${ids.order.slice(-6).toUpperCase()}`);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.id).toBe(ids.order);
    expect(res.data.returnable[ids.tote]).toEqual({ quantity: 2, unitRefund: 4000 });
    expect(res.data.returnable[ids.tee]).toEqual({ quantity: 1, unitRefund: 8000 });
  });

  it("gives the same pieces back only once, even when two returns race", async () => {
    const { ProcessReturnAction } = await import("@/actions/pos/returns.actions");
    const first = await ProcessReturnAction({ originalOrderId: ids.order, type: "PARTIAL_RETURN", items: [{ productId: ids.tote, quantity: 1 }], refundMethod: "cash" });
    expect(first).toMatchObject({ ok: true, data: { refundAmount: 4000 } });

    const twice = await Promise.all([1, 2].map(() =>
      ProcessReturnAction({ originalOrderId: ids.order, type: "PARTIAL_RETURN", items: [{ productId: ids.tote, quantity: 1 }], refundMethod: "cash" }),
    ));
    expect(twice.filter((r) => r.ok)).toHaveLength(1);
    expect(await state.prisma.posReturn.aggregate({ where: { originalOrderId: ids.order }, _sum: { refundAmount: true } })).toMatchObject({ _sum: { refundAmount: 8000 } });
    const stock = await state.prisma.branchInventory.findFirstOrThrow({ where: { branchId: ids.main, productId: ids.tote, variantId: null } });
    expect(stock.quantity).toBe(10);
  });

  it("counts the drawer the way the close does: float + cash sales − cash refunds", async () => {
    const { GetOpenShiftCashAction } = await import("@/actions/pos/shift.actions");
    expect(await GetOpenShiftCashAction()).toMatchObject({ expectedCash: 10000 + 16000 - 8000 });
  });

  it("won't take back a cancelled order or an online order that wasn't delivered", async () => {
    const { GetOrderForReturnAction } = await import("@/actions/pos/returns.actions");
    const online = await state.prisma.order.create({
      data: { storeId: ids.store, guestSessionId: "g1", status: "PENDING", paymentMethod: "cod", subtotal: 5000, total: 5000, fullName: "A", phone: "01000000000", address: "x", items: { create: [{ productId: ids.tote, price: 5000, quantity: 1 }] } },
    });
    const pending = await GetOrderForReturnAction(online.id);
    expect(pending).toMatchObject({ ok: false, error: "الطلب الأونلاين يترجع بعد ما يتسلّم للعميل" });
    await state.prisma.order.update({ where: { id: online.id }, data: { status: "CANCELED" } });
    expect(await GetOrderForReturnAction(online.id)).toMatchObject({ ok: false, error: "الطلب ده متلغي — مفيش حاجة ترجع منه" });
  });
});
