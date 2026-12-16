/**
 * Staff accounts, permissions, branch transfers and branch fees against a real
 * Postgres: an in-memory PGlite database built from prisma/schema.prisma
 * (nothing here touches DATABASE_URL). Runs the real server actions as the
 * owner, team members and an owner of another store, including the malicious
 * cases: escalating permissions, approving one's own transfer, paying twice,
 * replayed payment callbacks and reaching into another store.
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
// Kashier is never called: a top-up's payment is settled directly below.
vi.mock("@/lib/kashier", () => ({ getKashierConfig: () => null }));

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

const ids = {
  owner: "",
  otherOwner: "",
  store: "",
  otherStore: "",
  main: "",
  second: "",
  otherBranch: "",
  product: "",
  cashier: "",
  cashierMember: "",
  supervisor: "",
  supervisorMember: "",
  transfer: "",
};

const as = (userId: string | null, picked: string | null = null) => {
  state.userId = userId;
  state.picked = picked;
};

const ALL = { allBranches: true, branchIds: [] as string[] };

async function seed() {
  const p = state.prisma;
  const [owner, otherOwner] = await Promise.all(
    ["owner", "other-owner"].map((n) => p.user.create({ data: { email: `${n}@example.com`, name: n } })),
  );
  const store = await p.store.create({ data: { name: "Main Store", slug: "main-store", userId: owner.id, subscriptionStatus: "ACTIVE", balance: 0 } });
  const otherStore = await p.store.create({ data: { name: "Other Store", slug: "other-store", userId: otherOwner.id, subscriptionStatus: "ACTIVE", balance: 100_000 } });
  const main = await p.branch.create({ data: { storeId: store.id, name: "Main", isDefault: true } });
  // A branch from before branch fees: FREE (the column's default).
  const second = await p.branch.create({ data: { storeId: store.id, name: "Second" } });
  const otherBranch = await p.branch.create({ data: { storeId: otherStore.id, name: "Other main", isDefault: true } });
  const category = await p.category.create({ data: { name: "Bags", slug: "bags-x", storeId: store.id } });
  const product = await p.product.create({ data: { name: "Tote", slug: "tote-x", price: 300, stock: 10, storeId: store.id, categoryId: category.id } });
  await p.branchInventory.create({ data: { storeId: store.id, branchId: main.id, productId: product.id, quantity: 10 } });
  Object.assign(ids, {
    owner: owner.id,
    otherOwner: otherOwner.id,
    store: store.id,
    otherStore: otherStore.id,
    main: main.id,
    second: second.id,
    otherBranch: otherBranch.id,
    product: product.id,
  });
}

describe.skipIf(!hasPglite)("staff, permissions, transfers and branch fees (in-memory Postgres)", () => {
  it("seeds", async () => {
    await seed();
    expect(ids.product).toBeTruthy();
  });

  // ── Accounts ──────────────────────────────────────────────────────────────

  it("the owner creates a staff account: argon2id hash, no plaintext anywhere, limited to one branch", async () => {
    const { CreateStaffAccountAction } = await import("@/actions/team/team.actions");
    const { verifyPassword } = await import("@/lib/auth/password");
    as(ids.owner);

    const res = await CreateStaffAccountAction({
      name: "Cashier",
      email: "Cashier@Example.com ",
      password: "secret123",
      access: { role: "STORE_STAFF", permissions: [], allBranches: false, branchIds: [ids.second] },
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const user = await state.prisma.user.findUniqueOrThrow({ where: { email: "cashier@example.com" } });
    expect(user.managedByStoreId).toBe(ids.store);
    expect(user.password).toMatch(/^\$argon2id\$/);
    expect(user.password).not.toContain("secret123");
    expect((await verifyPassword(user.password!, "secret123")).valid).toBe(true);

    const member = await state.prisma.storeMember.findUniqueOrThrow({ where: { id: res.memberId }, include: { branches: true } });
    expect(member.role).toBe("STORE_STAFF");
    expect(member.branches.map((b) => b.branchId)).toEqual([ids.second]);
    ids.cashier = user.id;
    ids.cashierMember = member.id;

    // The log keeps who did it, never the password.
    const log = await state.prisma.storeAuditLog.findFirstOrThrow({ where: { storeId: ids.store, action: "member.created" } });
    expect(JSON.stringify(log)).not.toContain("secret123");
  });

  it("an email that already has a Casho account gets an invitation instead, and a second account is never made", async () => {
    const { CreateStaffAccountAction } = await import("@/actions/team/team.actions");
    as(ids.owner);
    const res = await CreateStaffAccountAction({ name: "Dup", email: "other-owner@example.com", password: "secret123", access: { role: "STORE_STAFF", permissions: [], ...ALL } });
    expect(res).toMatchObject({ ok: false, code: "EMAIL_TAKEN" });
    expect(await state.prisma.user.count({ where: { email: "other-owner@example.com" } })).toBe(1);
  });

  it("removing a store-made account gives its email back, so it can be made again", async () => {
    const { CreateStaffAccountAction, RemoveMemberAction } = await import("@/actions/team/team.actions");
    as(ids.owner);
    const access = { role: "STORE_STAFF" as const, permissions: [], ...ALL };
    const first = await CreateStaffAccountAction({ name: "Temp", email: "temp@example.com", password: "secret123", access });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect((await RemoveMemberAction(first.memberId)).ok).toBe(true);
    const old = await state.prisma.user.findFirstOrThrow({ where: { name: "Temp" } });
    expect(old.email).not.toBe("temp@example.com");
    expect(await state.prisma.session.count({ where: { userId: old.id } })).toBe(0);

    const again = await CreateStaffAccountAction({ name: "Temp", email: "temp@example.com", password: "secret123", access });
    expect(again.ok).toBe(true);
    if (again.ok) await RemoveMemberAction(again.memberId);
  });

  it("a member with team rights can't hand out permissions or branches they don't hold, or change themselves", async () => {
    const { CreateStaffAccountAction, UpdateMemberAccessAction } = await import("@/actions/team/team.actions");
    as(ids.owner);
    // A supervisor in the second branch who may add and manage staff, but has no money permissions.
    const sup = await CreateStaffAccountAction({
      name: "Supervisor",
      email: "sup@example.com",
      password: "secret123",
      access: {
        role: "STORE_CUSTOM",
        permissions: ["team.view", "team.create", "team.permissions", "orders.view", "pos.access"],
        allBranches: false,
        branchIds: [ids.second],
      },
    });
    expect(sup).toMatchObject({ ok: true });
    if (!sup.ok) return;
    ids.supervisorMember = sup.memberId;
    ids.supervisor = (await state.prisma.storeMember.findUniqueOrThrow({ where: { id: sup.memberId } })).userId;

    as(ids.supervisor, ids.store);
    // More than they have.
    const escalate = await CreateStaffAccountAction({
      name: "Helper",
      email: "helper@example.com",
      password: "secret123",
      access: { role: "STORE_CUSTOM", permissions: ["orders.view", "finance.profit"], allBranches: false, branchIds: [ids.second] },
    });
    expect(escalate.ok).toBe(false);
    // A branch they don't work in.
    const otherBranch = await CreateStaffAccountAction({
      name: "Helper",
      email: "helper@example.com",
      password: "secret123",
      access: { role: "STORE_CUSTOM", permissions: ["orders.view"], allBranches: false, branchIds: [ids.main] },
    });
    expect(otherBranch.ok).toBe(false);
    // Every branch (more than their one).
    const everyBranch = await CreateStaffAccountAction({
      name: "Helper",
      email: "helper@example.com",
      password: "secret123",
      access: { role: "STORE_CUSTOM", permissions: ["orders.view"], ...ALL },
    });
    expect(everyBranch.ok).toBe(false);
    // Owner-only permissions, even for the owner to give.
    as(ids.owner);
    const ownerOnly = await UpdateMemberAccessAction(ids.cashierMember, {
      access: { role: "STORE_CUSTOM", permissions: ["orders.view", "inventory.approve_transfers", "billing.manage"], customPermissions: true, allBranches: false, branchIds: [ids.second] },
    });
    expect(ownerOnly.ok).toBe(true);
    const saved = await state.prisma.storeMember.findUniqueOrThrow({ where: { id: ids.cashierMember } });
    expect(saved.permissions).not.toContain("inventory.approve_transfers");
    expect(saved.permissions).not.toContain("billing.manage");

    // Themselves.
    as(ids.supervisor, ids.store);
    const self = await UpdateMemberAccessAction(ids.supervisorMember, {
      access: { role: "STORE_CUSTOM", permissions: ["team.view", "team.create", "team.permissions", "orders.view", "pos.access", "finance.revenue"], customPermissions: true, allBranches: false, branchIds: [ids.second] },
    });
    expect(self.ok).toBe(false);
    expect(await state.prisma.user.count({ where: { email: "helper@example.com" } })).toBe(0);
    expect((await state.prisma.storeMember.findUniqueOrThrow({ where: { id: ids.supervisorMember } })).permissions).not.toContain("finance.revenue");
  });

  it("a forged role or a permission list from the browser never grants more than the server allows", async () => {
    const { UpdateMemberAccessAction } = await import("@/actions/team/team.actions");
    as(ids.owner);
    const forged = await UpdateMemberAccessAction(ids.cashierMember, {
      access: { role: "STORE_OWNER", permissions: ["store.ownership"], allBranches: true, branchIds: [] },
    });
    expect(forged.ok).toBe(false);
    expect((await state.prisma.storeMember.findUniqueOrThrow({ where: { id: ids.cashierMember } })).role).not.toBe("STORE_OWNER");
  });

  it("suspending a store-made account signs it out and locks login; reactivating opens it again", async () => {
    const { SetMemberActiveAction } = await import("@/actions/team/team.actions");
    const { staffAccountLocked } = await import("@/lib/team/account-access");
    await state.prisma.session.create({ data: { tokenHash: "cashier-session", userId: ids.cashier, expiresAt: new Date(Date.now() + 86_400_000) } });

    as(ids.owner);
    expect((await SetMemberActiveAction(ids.cashierMember, false)).ok).toBe(true);
    expect(await state.prisma.session.count({ where: { userId: ids.cashier } })).toBe(0);
    expect(await staffAccountLocked(ids.cashier)).toBe(true);

    // Suspended: the dashboard has no store for them.
    const { getDashboardContext } = await import("@/lib/store/store-guard");
    as(ids.cashier);
    expect(await getDashboardContext()).toBeNull();

    as(ids.owner);
    expect((await SetMemberActiveAction(ids.cashierMember, true)).ok).toBe(true);
    expect(await staffAccountLocked(ids.cashier)).toBe(false);
  });

  it("only the owner resets a password; it's hashed and every session is revoked", async () => {
    const { ResetMemberPasswordAction } = await import("@/actions/team/team.actions");
    const { verifyPassword } = await import("@/lib/auth/password");
    await state.prisma.session.create({ data: { tokenHash: "cashier-session-2", userId: ids.cashier, expiresAt: new Date(Date.now() + 86_400_000) } });

    as(ids.supervisor, ids.store);
    expect((await ResetMemberPasswordAction(ids.cashierMember, "hijack123")).ok).toBe(false);

    as(ids.owner);
    expect((await ResetMemberPasswordAction(ids.cashierMember, "newpass99")).ok).toBe(true);
    const user = await state.prisma.user.findUniqueOrThrow({ where: { id: ids.cashier } });
    expect((await verifyPassword(user.password!, "newpass99")).valid).toBe(true);
    expect((await verifyPassword(user.password!, "hijack123")).valid).toBe(false);
    expect(await state.prisma.session.count({ where: { userId: ids.cashier } })).toBe(0);
  });

  it("another store's owner can't see or change this store's team", async () => {
    const { SetMemberActiveAction, GetTeamMemberAction } = await import("@/actions/team/team.actions");
    as(ids.otherOwner);
    expect((await SetMemberActiveAction(ids.cashierMember, false)).ok).toBe(false);
    expect(await GetTeamMemberAction(ids.cashierMember)).toBeNull();
    expect((await state.prisma.storeMember.findUniqueOrThrow({ where: { id: ids.cashierMember } })).isActive).toBe(true);
  });

  // ── Transfers ─────────────────────────────────────────────────────────────

  it("a member requests a transfer from their branch only; it waits for the owner and moves nothing", async () => {
    const { CreateTransferAction, ApproveTransferAction } = await import("@/actions/inventory/transfers.actions");
    as(ids.owner);
    // The supervisor now works in the main branch too and may request transfers.
    const { UpdateMemberAccessAction } = await import("@/actions/team/team.actions");
    expect(
      (
        await UpdateMemberAccessAction(ids.supervisorMember, {
          access: { role: "STORE_CUSTOM", permissions: ["team.view", "inventory.view", "inventory.transfer", "inventory.receive"], customPermissions: true, allBranches: false, branchIds: [ids.main] },
        })
      ).ok,
    ).toBe(true);

    as(ids.supervisor, ids.store);
    // From a branch they don't work in.
    const wrongBranch = await CreateTransferAction({ fromBranchId: ids.second, toBranchId: ids.main, items: [{ productId: ids.product, requestedQuantity: 1 }] });
    expect(wrongBranch.ok).toBe(false);
    // approveNow is the owner's: ignored for a member.
    const req = await CreateTransferAction({ fromBranchId: ids.main, toBranchId: ids.second, items: [{ productId: ids.product, requestedQuantity: 4 }], approveNow: true, receiveNow: true });
    expect(req.ok).toBe(true);
    if (!req.ok) return;
    ids.transfer = req.id;

    const t = await state.prisma.stockTransfer.findUniqueOrThrow({ where: { id: req.id } });
    expect(t.status).toBe("PENDING");
    const stock = await state.prisma.branchInventory.findFirstOrThrow({ where: { branchId: ids.main, productId: ids.product, variantId: null } });
    expect(stock.quantity).toBe(10);
    expect(await state.prisma.notification.count({ where: { userId: ids.owner, type: "TRANSFER_REQUESTED" } })).toBe(1);

    // Approving their own request is the owner's.
    expect((await ApproveTransferAction(req.id)).ok).toBe(false);
    expect((await state.prisma.stockTransfer.findUniqueOrThrow({ where: { id: req.id } })).status).toBe("PENDING");
  });

  it("two approvals at once move the stock once", async () => {
    const { ApproveTransferAction } = await import("@/actions/inventory/transfers.actions");
    as(ids.owner);
    const results = await Promise.all([ApproveTransferAction(ids.transfer), ApproveTransferAction(ids.transfer)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);

    const from = await state.prisma.branchInventory.findFirstOrThrow({ where: { branchId: ids.main, productId: ids.product, variantId: null } });
    expect(from.quantity).toBe(6);
    expect((await state.prisma.product.findUniqueOrThrow({ where: { id: ids.product } })).stock).toBe(6);
    expect(await state.prisma.stockMovement.count({ where: { reference: ids.transfer, type: "TRANSFER_OUT" } })).toBe(1);
    expect((await state.prisma.stockTransfer.findUniqueOrThrow({ where: { id: ids.transfer } })).status).toBe("SHIPPED");
  });

  it("receiving twice adds the units once", async () => {
    const { ReceiveTransferAction } = await import("@/actions/inventory/transfers.actions");
    as(ids.owner);
    const results = await Promise.all([ReceiveTransferAction({ transferId: ids.transfer }), ReceiveTransferAction({ transferId: ids.transfer })]);
    expect(results.filter((r) => r.ok).length).toBeGreaterThanOrEqual(1);
    const to = await state.prisma.branchInventory.findFirstOrThrow({ where: { branchId: ids.second, productId: ids.product, variantId: null } });
    expect(to.quantity).toBe(4);
    expect((await state.prisma.product.findUniqueOrThrow({ where: { id: ids.product } })).stock).toBe(10);
  });

  it("a request for more than the branch holds is refused at approval and moves nothing", async () => {
    const { CreateTransferAction, ApproveTransferAction } = await import("@/actions/inventory/transfers.actions");
    as(ids.supervisor, ids.store);
    const req = await CreateTransferAction({ fromBranchId: ids.main, toBranchId: ids.second, items: [{ productId: ids.product, requestedQuantity: 50 }] });
    expect(req.ok).toBe(true);
    if (!req.ok) return;

    as(ids.owner);
    expect((await ApproveTransferAction(req.id)).ok).toBe(false);
    expect((await state.prisma.stockTransfer.findUniqueOrThrow({ where: { id: req.id } })).status).toBe("PENDING");
    expect((await state.prisma.branchInventory.findFirstOrThrow({ where: { branchId: ids.main, productId: ids.product, variantId: null } })).quantity).toBe(6);
  });

  it("another store can't read, approve or reject this store's transfers", async () => {
    const { ApproveTransferAction, RejectTransferAction, GetTransferDetailAction } = await import("@/actions/inventory/transfers.actions");
    as(ids.otherOwner);
    expect((await ApproveTransferAction(ids.transfer)).ok).toBe(false);
    expect((await RejectTransferAction(ids.transfer, "no")).ok).toBe(false);
    expect(await GetTransferDetailAction(ids.transfer)).toBeNull();
  });

  // ── Branch fees ───────────────────────────────────────────────────────────

  it("a member can't open or pay for a branch, whatever they send", async () => {
    const { CreateBranchAction } = await import("@/actions/inventory/branches.actions");
    as(ids.supervisor, ids.store);
    await expect(
      CreateBranchAction({ name: "Sneaky", requestId: "req-member-0001", confirmedPrice: 30000, confirmedInterval: "MONTHLY", pay: "balance" }),
    ).rejects.toThrow();
    expect(await state.prisma.branch.count({ where: { name: "Sneaky" } })).toBe(0);
  });

  it("with a short balance the branch is opened switched off, nothing is charged, and a retry doesn't open a second one", async () => {
    const { CreateBranchAction } = await import("@/actions/inventory/branches.actions");
    as(ids.owner);
    const input = { name: "Maadi", requestId: "req-owner-0001", confirmedPrice: 30000, confirmedInterval: "MONTHLY" as const, pay: "balance" as const };
    const first = await CreateBranchAction(input);
    const again = await CreateBranchAction(input);
    expect(first).toMatchObject({ ok: true, state: "pending" });
    expect(again).toMatchObject({ ok: true, state: "pending" });
    if (!first.ok || !again.ok) return;
    expect(again.branchId).toBe(first.branchId);

    const branch = await state.prisma.branch.findUniqueOrThrow({ where: { id: first.branchId } });
    expect(branch).toMatchObject({ isActive: false, billingStatus: "PENDING_PAYMENT", billingPrice: 30000, billingInterval: "MONTHLY" });
    expect(await state.prisma.branch.count({ where: { storeId: ids.store, name: "Maadi" } })).toBe(1);
    expect(await state.prisma.branchCharge.count()).toBe(0);
    expect((await state.prisma.store.findUniqueOrThrow({ where: { id: ids.store } })).balance).toBe(0);

    // An unpaid branch can't be switched on by hand.
    const { UpdateBranchAction } = await import("@/actions/inventory/branches.actions");
    expect((await UpdateBranchAction(first.branchId, { isActive: true })).ok).toBe(false);
  });

  it("a price that changed since the owner confirmed it is refused", async () => {
    const { CreateBranchAction } = await import("@/actions/inventory/branches.actions");
    as(ids.owner);
    const res = await CreateBranchAction({ name: "Cheap", requestId: "req-owner-0002", confirmedPrice: 100, confirmedInterval: "MONTHLY", pay: "balance" });
    expect(res).toMatchObject({ ok: false, code: "PRICE_CHANGED" });
    expect(await state.prisma.branch.count({ where: { name: "Cheap" } })).toBe(0);
  });

  it("a Kashier top-up for the branch pays it once, however many times the callback arrives", async () => {
    const { settleTopupPayment } = await import("@/lib/payments/settle");
    const branch = await state.prisma.branch.findFirstOrThrow({ where: { storeId: ids.store, name: "Maadi" } });
    const topup = await state.prisma.topupRequest.create({
      data: { storeId: ids.store, amount: 30000, method: "KASHIER", status: "PENDING", branchId: branch.id },
    });

    const results = await Promise.all([
      settleTopupPayment({ topupRequestId: topup.id, paid: true, paymentReference: "k-1", providerLabel: "Kashier" }),
      settleTopupPayment({ topupRequestId: topup.id, paid: true, paymentReference: "k-1", providerLabel: "Kashier" }),
    ]);
    expect(results.filter((r) => r === "credited")).toHaveLength(1);
    expect(await settleTopupPayment({ topupRequestId: topup.id, paid: true, paymentReference: "k-1", providerLabel: "Kashier" })).toBe("already");

    const paid = await state.prisma.branch.findUniqueOrThrow({ where: { id: branch.id } });
    expect(paid).toMatchObject({ isActive: true, billingStatus: "ACTIVE", billingPeriods: 1 });
    const charges = await state.prisma.branchCharge.findMany({ where: { branchId: branch.id } });
    expect(charges).toHaveLength(1);
    expect(charges[0]).toMatchObject({ amount: 30000, period: 0, topupRequestId: topup.id });
    const ledger = await state.prisma.balanceTransaction.findMany({ where: { storeId: ids.store }, orderBy: { createdAt: "asc" } });
    expect(ledger.map((l) => [l.type, l.amount])).toEqual([
      ["TOPUP", 30000],
      ["BRANCH_CHARGE", -30000],
    ]);
    expect((await state.prisma.store.findUniqueOrThrow({ where: { id: ids.store } })).balance).toBe(0);
    // Branch fees are never subscription revenue.
    expect(await state.prisma.balanceTransaction.count({ where: { storeId: ids.store, type: "SUBSCRIPTION_CHARGE" } })).toBe(0);
  });

  it("paying from the balance twice at once charges once", async () => {
    const { CreateBranchAction, PayBranchAction } = await import("@/actions/inventory/branches.actions");
    as(ids.owner);
    const opened = await CreateBranchAction({ name: "Zamalek", requestId: "req-owner-0003", confirmedPrice: 30000, confirmedInterval: "MONTHLY", pay: "later" });
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    await state.prisma.store.update({ where: { id: ids.store }, data: { balance: 50000 } });

    const results = await Promise.all([PayBranchAction(opened.branchId, "balance"), PayBranchAction(opened.branchId, "balance")]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await state.prisma.branchCharge.count({ where: { branchId: opened.branchId } })).toBe(1);
    expect((await state.prisma.store.findUniqueOrThrow({ where: { id: ids.store } })).balance).toBe(20000);
    expect((await PayBranchAction(opened.branchId, "balance")).ok).toBe(false);
  });

  it("a paid branch with payment history can't be deleted, only switched off and back on for free", async () => {
    const { DeleteBranchAction, UpdateBranchAction } = await import("@/actions/inventory/branches.actions");
    const branch = await state.prisma.branch.findFirstOrThrow({ where: { storeId: ids.store, name: "Zamalek" } });
    as(ids.owner);
    expect((await DeleteBranchAction(branch.id)).ok).toBe(false);
    expect((await UpdateBranchAction(branch.id, { isActive: false })).ok).toBe(true);
    expect((await UpdateBranchAction(branch.id, { isActive: true })).ok).toBe(true);
    expect(await state.prisma.branchCharge.count({ where: { branchId: branch.id } })).toBe(1);
  });

  it("another store can't pay for, rename or delete this store's branch", async () => {
    const { PayBranchAction, UpdateBranchAction, DeleteBranchAction } = await import("@/actions/inventory/branches.actions");
    const branch = await state.prisma.branch.findFirstOrThrow({ where: { storeId: ids.store, name: "Zamalek" } });
    as(ids.otherOwner);
    expect((await PayBranchAction(branch.id, "balance")).ok).toBe(false);
    expect((await UpdateBranchAction(branch.id, { name: "Mine" })).ok).toBe(false);
    expect((await DeleteBranchAction(branch.id)).ok).toBe(false);
    expect((await state.prisma.branch.findUniqueOrThrow({ where: { id: branch.id } })).name).toBe("Zamalek");
    expect((await state.prisma.store.findUniqueOrThrow({ where: { id: ids.otherStore } })).balance).toBe(100_000);
  });

  it("monthly branches renew from the balance, stop when it's short, and come back after a top-up", async () => {
    const { renewStoreBranches } = await import("@/lib/branches/billing");
    const start = new Date("2026-12-01T10:00:00Z");
    const branch = await state.prisma.branch.create({
      data: {
        storeId: ids.store,
        name: "Monthly",
        isActive: true,
        billingStatus: "ACTIVE",
        billingInterval: "MONTHLY",
        billingPrice: 30000,
        billingPeriods: 1,
        paidUntil: start,
      },
    });
    await state.prisma.store.update({ where: { id: ids.store }, data: { balance: 30000 } });

    // Due: renewed once, even if two runs overlap.
    const now = new Date(start.getTime() + 3_600_000);
    const [a, b] = await Promise.all([renewStoreBranches(ids.store, now), renewStoreBranches(ids.store, now)]);
    expect(a.renewed + b.renewed).toBe(1);
    let row = await state.prisma.branch.findUniqueOrThrow({ where: { id: branch.id } });
    expect(row.billingPeriods).toBe(2);
    // Same date next month, like the store's monthly subscription.
    expect(row.paidUntil).toEqual(new Date("2027-01-01T10:00:00Z"));
    expect(await state.prisma.branchCharge.count({ where: { branchId: branch.id } })).toBe(1);

    // Next month with no balance: stopped, nothing charged.
    const later = new Date(row.paidUntil!.getTime() + 3_600_000);
    const stopped = await renewStoreBranches(ids.store, later);
    expect(stopped.suspended).toBe(1);
    row = await state.prisma.branch.findUniqueOrThrow({ where: { id: branch.id } });
    expect(row).toMatchObject({ billingStatus: "PAST_DUE", isActive: false });
    expect(await state.prisma.notification.count({ where: { storeId: ids.store, type: "BRANCH_BILLING" } })).toBeGreaterThanOrEqual(1);

    // A top-up: the next run brings it back.
    await state.prisma.store.update({ where: { id: ids.store }, data: { balance: 30000 } });
    const back = await renewStoreBranches(ids.store, new Date(later.getTime() + 3_600_000));
    expect(back.retried).toBe(1);
    row = await state.prisma.branch.findUniqueOrThrow({ where: { id: branch.id } });
    expect(row).toMatchObject({ billingStatus: "ACTIVE", isActive: true, billingPeriods: 3 });
    expect(await state.prisma.branchCharge.count({ where: { branchId: branch.id } })).toBe(2);
  });

  it("3 days before a renewal the balance won't cover, the owner is warned once", async () => {
    const { warnUpcomingBranchRenewals } = await import("@/lib/branches/billing");
    const now = new Date();
    const branch = await state.prisma.branch.create({
      data: {
        storeId: ids.store,
        name: "Soon",
        isActive: true,
        billingStatus: "ACTIVE",
        billingInterval: "MONTHLY",
        billingPrice: 30000,
        billingPeriods: 1,
        paidUntil: new Date(now.getTime() + 2 * 86_400_000),
      },
    });
    const warnings = () =>
      state.prisma.notification.count({ where: { storeId: ids.store, type: "BRANCH_BILLING", data: { path: ["kind"], equals: "renewal_soon" } } });

    // Enough balance: nothing to say.
    await state.prisma.store.update({ where: { id: ids.store }, data: { balance: 1_000_000 } });
    expect(await warnUpcomingBranchRenewals(now)).toBe(0);

    // Short: one heads-up with the top-up link, and the next hourly runs stay quiet.
    await state.prisma.store.update({ where: { id: ids.store }, data: { balance: 10000 } });
    expect(await warnUpcomingBranchRenewals(now)).toBe(1);
    expect(await warnUpcomingBranchRenewals(new Date(now.getTime() + 3_600_000))).toBe(0);
    expect(await warnings()).toBe(1);
    const note = await state.prisma.notification.findFirstOrThrow({ where: { storeId: ids.store, type: "BRANCH_BILLING" }, orderBy: { createdAt: "desc" } });
    expect(note.message).toContain("Soon");
    expect(note.href).toMatch(/^\/dashboard\/balance\/topup\?amount=\d+$/);

    // Not another store's business.
    expect(await state.prisma.notification.count({ where: { storeId: ids.otherStore, type: "BRANCH_BILLING" } })).toBe(0);
    await state.prisma.branch.delete({ where: { id: branch.id } });
    await state.prisma.store.update({ where: { id: ids.store }, data: { balance: 0 } });
  });

  it("the branches that existed before branch fees stay free and running", async () => {
    const second = await state.prisma.branch.findUniqueOrThrow({ where: { id: ids.second } });
    expect(second).toMatchObject({ billingStatus: "FREE", isActive: true });
    expect(await state.prisma.branchCharge.count({ where: { branchId: { in: [ids.main, ids.second] } } })).toBe(0);
  });

  it("the owner sees the activity log; a member doesn't", async () => {
    const { GetStoreActivityAction } = await import("@/actions/team/team.actions");
    as(ids.owner);
    const log = await GetStoreActivityAction({});
    const actions = log.rows.map((r) => r.action);
    expect(actions).toEqual(expect.arrayContaining(["member.created", "transfer.requested", "transfer.approved", "branch.created", "branch.paid"]));
    as(ids.supervisor, ids.store);
    await expect(GetStoreActivityAction({})).rejects.toThrow();
  });
});
