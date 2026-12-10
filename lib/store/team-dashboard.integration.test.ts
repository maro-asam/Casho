/**
 * A store's team in the merchant dashboard, against a real Postgres: an
 * in-memory PGlite database built from prisma/schema.prisma (nothing here
 * touches DATABASE_URL). Runs the real dashboard actions as the owner, a
 * manager who also owns a store of their own, a staff member and an outsider:
 * each lands in the right store, and each role does only what it may.
 */
import { spawnSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

// PGlite comes with prisma (@prisma/dev), not as a direct dependency: load it untyped so the
// app's type check never depends on its version, and skip the suite where it isn't installed.
const load = (specifier: string) => import(/* @vite-ignore */ specifier);
const hasPglite = await load("@electric-sql/pglite-socket").then(
  () => true,
  () => false,
);

const state = vi.hoisted(() => ({
  prisma: null as unknown as PrismaClient,
  userId: null as string | null,
  /** The `activeStore` cookie: the store picked in the account menu's switcher. */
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
  cookies: async () => ({ get: (name: string) => (name === "activeStore" && state.picked ? { value: state.picked } : undefined) }),
  headers: async () => new Map<string, string>(),
}));
// One request per call here: React's per-request cache must not carry one user's store to the next.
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
  // Partial unique indexes live in the migrations only (Prisma's schema can't say "WHERE"); stock upserts need them.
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

const ids = { owner: "", manager: "", staff: "", outsider: "", store: "", managersStore: "", category: "", product: "", order: "" };

/** Signed in as `userId`, with `picked` chosen in the store switcher (or nothing picked). */
const as = (userId: string, picked: string | null = null) => {
  state.userId = userId;
  state.picked = picked;
};

function productForm(name: string, categoryId: string) {
  const fd = new FormData();
  fd.set("name", name);
  fd.set("price", "250");
  fd.set("categoryId", categoryId);
  fd.set("stock", "5");
  fd.set("isActive", "on");
  return fd;
}

async function seed() {
  const p = state.prisma;
  const [owner, manager, staff, outsider] = await Promise.all(
    ["owner", "manager", "staff", "outsider"].map((n) => p.user.create({ data: { email: `${n}@example.com`, name: n } })),
  );
  const store = await p.store.create({ data: { name: "Team Store", slug: "team-store", userId: owner.id, subscriptionStatus: "ACTIVE" } });
  // The manager signed up too, so they own a store of their own.
  const managersStore = await p.store.create({ data: { name: "Manager's Own", slug: "managers-own", userId: manager.id, subscriptionStatus: "ACTIVE" } });
  await p.storeMember.createMany({
    data: [
      { userId: manager.id, storeId: store.id, role: "STORE_MANAGER" },
      { userId: staff.id, storeId: store.id, role: "STORE_STAFF" },
    ],
  });
  const category = await p.category.create({ data: { name: "Bags", slug: "bags", storeId: store.id } });
  const product = await p.product.create({ data: { name: "Tote", slug: "tote-1", price: 300, stock: 4, storeId: store.id, categoryId: category.id } });
  const order = await p.order.create({
    data: { guestSessionId: "g1", storeId: store.id, paymentMethod: "cash_on_delivery", subtotal: 30000, total: 30000, fullName: "Mona", phone: "01012345678", address: "Cairo" },
  });
  await p.notification.createMany({
    data: [
      { storeId: store.id, type: "NEW_ORDER", title: "طلب جديد", message: "Mona" },
      { storeId: store.id, type: "LOW_STOCK", title: "مخزون", message: "Tote" },
      { storeId: store.id, type: "TOPUP_APPROVED", title: "شحن رصيد", message: "500" },
    ],
  });
  Object.assign(ids, {
    owner: owner.id,
    manager: manager.id,
    staff: staff.id,
    outsider: outsider.id,
    store: store.id,
    managersStore: managersStore.id,
    category: category.id,
    product: product.id,
    order: order.id,
  });
}

describe.skipIf(!hasPglite)("a store's team in the dashboard (in-memory Postgres)", () => {
  it("seeds", async () => {
    await seed();
    expect(ids.order).toBeTruthy();
  });

  it("a manager working in the team store adds the product there — not in the store they own", async () => {
    const { CreateProductAction } = await import("@/actions/products/products.actions");
    as(ids.manager, ids.store);
    const res = await CreateProductAction({ success: false, message: "" }, productForm("Backpack", ids.category));
    expect(res.success).toBe(true);
    const created = await state.prisma.product.findUniqueOrThrow({ where: { id: res.productData!.id }, select: { storeId: true } });
    expect(created.storeId).toBe(ids.store);
    expect(await state.prisma.product.count({ where: { storeId: ids.managersStore } })).toBe(0);
  });

  it("with nothing picked, the manager's dashboard is their own store, as before", async () => {
    const { getDashboardContext } = await import("@/lib/store/store-guard");
    as(ids.manager);
    expect(await getDashboardContext()).toMatchObject({ storeId: ids.managersStore, isOwner: true });
  });

  it("a manager hides products, renames categories, moves orders and tags customers in the team store", async () => {
    const { SetProductFlagsAction } = await import("@/actions/products/products.actions");
    const { UpdateCategoryAction } = await import("@/actions/admin/categories.actions");
    const { UpdateOrderStatusAction } = await import("@/actions/store/orders.actions");
    const { CreateTagAction } = await import("@/actions/crm/customer-tags.actions");
    as(ids.manager, ids.store);

    expect(await SetProductFlagsAction(ids.product, { isActive: false })).toEqual({ ok: true });
    expect((await UpdateCategoryAction(ids.category, ids.store, "Bags & more")).ok).toBe(true);
    expect(await UpdateOrderStatusAction(ids.order, ids.store, "PAID")).toEqual({ success: true });
    expect((await CreateTagAction("VIP", "#000000")).success).toBe(true);

    const p = state.prisma;
    expect((await p.product.findUniqueOrThrow({ where: { id: ids.product } })).isActive).toBe(false);
    expect((await p.category.findUniqueOrThrow({ where: { id: ids.category } })).name).toBe("Bags & more");
    expect((await p.order.findUniqueOrThrow({ where: { id: ids.order } })).status).toBe("PAID");
    expect(await p.customerTag.count({ where: { storeId: ids.store, name: "VIP" } })).toBe(1);
  });

  it("staff move orders and work with customers, but can't touch products, categories, shipping or the blocklist", async () => {
    const { CreateProductAction, SetProductFlagsAction } = await import("@/actions/products/products.actions");
    const { UpdateCategoryAction } = await import("@/actions/admin/categories.actions");
    const { UpdateOrderStatusAction } = await import("@/actions/store/orders.actions");
    const { BlockPhoneAction } = await import("@/actions/store/fraud.actions");
    const { CreateShipmentAction } = await import("@/actions/store/shipments.actions");
    const { CreateTagAction } = await import("@/actions/crm/customer-tags.actions");
    // Staff own no store: the dashboard opens the store they're on the team of, picked or not.
    as(ids.staff);

    expect(await UpdateOrderStatusAction(ids.order, ids.store, "SHIPPED")).toEqual({ success: true });
    expect((await CreateTagAction("Regular", "#111111")).success).toBe(true);

    expect((await CreateProductAction({ success: false, message: "" }, productForm("Wallet", ids.category))).success).toBe(false);
    expect((await SetProductFlagsAction(ids.product, { isActive: true })).ok).toBe(false);
    await expect(UpdateCategoryAction(ids.category, ids.store, "Hacked")).rejects.toThrow("مش مسموحلك");
    await expect(BlockPhoneAction(ids.store, { phone: "01099999999" })).rejects.toThrow("مش مسموحلك");
    expect((await CreateShipmentAction(ids.order, new FormData())).success).toBe(false);

    const p = state.prisma;
    expect(await p.product.count({ where: { name: "Wallet" } })).toBe(0);
    expect((await p.product.findUniqueOrThrow({ where: { id: ids.product } })).isActive).toBe(false);
    expect((await p.category.findUniqueOrThrow({ where: { id: ids.category } })).name).toBe("Bags & more");
    expect(await p.blockedPhone.count()).toBe(0);
    expect((await p.order.findUniqueOrThrow({ where: { id: ids.order } })).status).toBe("SHIPPED");
  });

  it("someone off the team gets nothing, even with the store's id in hand or in the cookie", async () => {
    const { CreateProductAction, DeleteProductAction } = await import("@/actions/products/products.actions");
    const { UpdateOrderStatusAction } = await import("@/actions/store/orders.actions");
    const { GetCRMCustomersAction } = await import("@/actions/crm/customers.actions");
    as(ids.outsider, ids.store);

    expect((await CreateProductAction({ success: false, message: "" }, productForm("Stolen", ids.category))).success).toBe(false);
    expect((await DeleteProductAction(ids.product)).ok).toBe(false);
    await expect(UpdateOrderStatusAction(ids.order, ids.store, "CANCELED")).rejects.toThrow();
    await expect(GetCRMCustomersAction({})).rejects.toThrow();

    expect(await state.prisma.product.count({ where: { id: ids.product } })).toBe(1);
    expect((await state.prisma.order.findUniqueOrThrow({ where: { id: ids.order } })).status).toBe("SHIPPED");
  });

  it("the team sees the store's orders and stock in the bell — never its billing — and only the owner deletes them", async () => {
    const { GetNotificationsAction, MarkAllNotificationsAsReadAction, DeleteReadNotificationsAction } = await import(
      "@/actions/notifications/notifications.actions"
    );
    const typesFor = async () => (await GetNotificationsAction(50)).notifications.map((n) => n.type).sort();

    as(ids.staff);
    // The status changes above added ORDER_STATUS_CHANGED rows for the store.
    expect(await typesFor()).not.toContain("TOPUP_APPROVED");
    expect(await typesFor()).not.toContain("LOW_STOCK");
    expect(await typesFor()).toContain("NEW_ORDER");

    as(ids.manager, ids.store);
    expect(await typesFor()).toEqual(expect.arrayContaining(["NEW_ORDER", "LOW_STOCK"]));
    expect(await typesFor()).not.toContain("TOPUP_APPROVED");

    // One inbox: a manager marking them read marks them read; deleting is the owner's.
    await MarkAllNotificationsAsReadAction();
    await DeleteReadNotificationsAction();
    const p = state.prisma;
    expect(await p.notification.count({ where: { storeId: ids.store, type: "NEW_ORDER", readAt: { not: null } } })).toBe(1);
    expect(await p.notification.count({ where: { storeId: ids.store, type: "TOPUP_APPROVED", readAt: null } })).toBe(1);
    // The status change the manager made carries their userId, and it survived too.
    expect(await p.notification.count({ where: { storeId: ids.store, type: "ORDER_STATUS_CHANGED", userId: ids.manager } })).toBe(1);

    as(ids.owner);
    expect(await typesFor()).toContain("TOPUP_APPROVED");
  });

  it("the sidebar badges count the team store", async () => {
    const { GetNavBadgesAction } = await import("@/actions/notifications/nav-badges.actions");
    await state.prisma.order.create({
      data: { guestSessionId: "g2", storeId: ids.store, paymentMethod: "cash_on_delivery", subtotal: 100, total: 100, fullName: "Ali", phone: "01011111111", address: "Giza" },
    });
    as(ids.staff);
    expect((await GetNavBadgesAction())["/orders"]).toBe(1);
    as(ids.manager);
    expect((await GetNavBadgesAction())["/orders"]).toBe(0);
  });

  it("the owner still works in their store as always", async () => {
    const { CreateProductAction } = await import("@/actions/products/products.actions");
    as(ids.owner);
    const res = await CreateProductAction({ success: false, message: "" }, productForm("Clutch", ids.category));
    expect(res.success).toBe(true);
    expect((await state.prisma.product.findUniqueOrThrow({ where: { id: res.productData!.id } })).storeId).toBe(ids.store);
  });
});
