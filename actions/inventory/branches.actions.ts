"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { BranchBillingInterval, BranchBillingStatus, PosShiftStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertCanUse, FEATURE_KEYS } from "@/lib/entitlements";
import { logSecurityEvent } from "@/lib/auth/security-log";
import { recordStoreAudit } from "@/lib/audit/store-audit";
import { ALL_BRANCHES } from "@/lib/store/branch-access";
import { BranchBillingError, branchShortfall, openBranch, payBranchFromBalance, type ChargeOutcome } from "@/lib/branches/billing";
import { billingAllowsActive, billingState, branchPricing, needsPayment } from "@/lib/branches/pricing";
import { getKashierConfig } from "@/lib/kashier";
import { KashierStartError, MIN_TOPUP_PIASTERS, startKashierTopup } from "@/lib/payments/kashier-start";
import {
  ACTIVE_BRANCH_COOKIE,
  BranchAccessError,
  getDefaultBranch,
  requireBranchAccess,
  type Surface,
} from "@/lib/store/branch-context";

/** Opening, closing, deleting and the main branch are the owner's (branches.create is owner-only). */
async function requireBranchOwner() {
  return requireBranchAccess("branches.create");
}

/** Lists of branches feed inventory forms too, so any inventory permission reads them. */
const BRANCH_LIST_PERMISSIONS = [
  "branches.view",
  "inventory.view",
  "inventory.update",
  "inventory.receive",
  "inventory.transfer",
] as const;

/** Picking a branch to look at (reports, inventory); the POS asks for pos.access. */
const BRANCH_SWITCH_PERMISSIONS = [
  ...BRANCH_LIST_PERMISSIONS,
  "inventory.history",
  "branches.reports",
  "dashboard.sales",
  "dashboard.analytics",
  "finance.revenue",
] as const;

function revalidateBranches() {
  revalidatePath("/dashboard/inventory/branches");
  revalidatePath("/pos");
  revalidatePath("/dashboard", "layout");
}

export async function GetBranchesAction() {
  const ctx = await requireBranchAccess(BRANCH_LIST_PERMISSIONS);

  return prisma.branch.findMany({
    where: { storeId: ctx.storeId, ...(ctx.isOwner ? {} : { id: { in: ctx.branches.map((b) => b.id) } }) },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      address: true,
      phone: true,
      isDefault: true,
      isActive: true,
      createdAt: true,
      billingStatus: true,
      billingInterval: true,
      billingPrice: true,
      paidUntil: true,
      _count: {
        select: {
          inventory: true,
          shifts: { where: { status: PosShiftStatus.OPEN } },
          members: true,
        },
      },
    },
  });
}

export async function GetOrCreateDefaultBranchAction() {
  const ctx = await requireBranchAccess(BRANCH_LIST_PERMISSIONS);
  const branch = await getDefaultBranch(ctx.storeId);
  return { id: branch.id, name: branch.name };
}

/**
 * Remembers which branch the user is looking at. The cookie is only a preference —
 * every action re-checks access — but we still refuse branches the user can't use.
 */
export async function SwitchBranchAction(branchId: string, surface: Surface = "dashboard") {
  const ctx = await requireBranchAccess(surface === "pos" ? ["pos.access"] : BRANCH_SWITCH_PERMISSIONS, surface);
  if (branchId !== ALL_BRANCHES && !ctx.branches.some((b) => b.id === branchId)) throw new BranchAccessError();

  (await cookies()).set(ACTIVE_BRANCH_COOKIE, branchId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  return { success: true };
}

export type BranchResult = { ok: true; message?: string } | { ok: false; message: string };

export type CreateBranchResult =
  | { ok: true; branchId: string; state: "active" | "pending"; checkoutUrl?: string; message: string }
  | { ok: false; message: string; code?: "PRICE_CHANGED" };

const PAYMENT_MESSAGES: Record<ChargeOutcome, string> = {
  paid: "الفرع اتدفع واشتغل",
  short: "رصيدك مش مكفّي — اشحن الفرق وادفع",
  not_needed: "الفرع مش محتاج دفع دلوقتي",
  busy: "في دفع شغال للفرع ده دلوقتي — استنى ثانية وحدّث الصفحة",
  missing: "الفرع غير موجود",
};

const REQUEST_ID = /^[A-Za-z0-9-]{8,64}$/;

function cleanBranchFields(data: { name?: string; address?: string | null; phone?: string | null }) {
  const name = data.name?.trim() ?? "";
  if (!name) return { error: "اسم الفرع مطلوب" } as const;
  if (name.length > 80) return { error: "اسم الفرع طويل أوي" } as const;
  const address = data.address?.trim().slice(0, 200) || null;
  const phone = data.phone?.trim().slice(0, 30) || null;
  return { name, address, phone } as const;
}

/** Card payments top up whole pounds, at least Casho's minimum top-up. */
function cardAmountFor(shortfall: number) {
  return Math.max(MIN_TOPUP_PIASTERS, Math.ceil(shortfall / 100) * 100);
}

/** Pays the branch from the balance, or opens Kashier for the difference. */
async function settleBranchPayment(storeId: string, branchId: string, userId: string, method: "balance" | "card") {
  const quote = await branchShortfall(storeId, branchId);
  if (!quote) return { outcome: "missing" as const };
  if (quote.shortfall === 0) {
    return { outcome: await payBranchFromBalance({ storeId, branchId, actorId: userId }) };
  }
  if (method === "balance") return { outcome: "short" as const };
  const checkoutUrl = await startKashierTopup({
    storeId,
    amount: cardAmountFor(quote.shortfall),
    branchId,
    description: "Casho branch fee",
  });
  return { outcome: "card" as const, checkoutUrl };
}

/** What adding a branch costs today, for the confirmation step (owner only). */
export async function GetBranchPricingAction() {
  const ctx = await requireBranchOwner();
  const store = await prisma.store.findUnique({ where: { id: ctx.storeId }, select: { balance: true } });
  const pricing = branchPricing();
  return { ...pricing, balance: store?.balance ?? 0, cardAvailable: !!getKashierConfig(), minCard: MIN_TOPUP_PIASTERS };
}

/**
 * Opens an additional branch. The owner confirmed the price on the page
 * (`confirmedPrice` / `confirmedInterval`, refused when it changed since);
 * the branch stays off until it is paid. `pay`: from the balance, by card for
 * the difference, or later.
 */
export async function CreateBranchAction(data: {
  name: string;
  address?: string;
  phone?: string;
  requestId: string;
  confirmedPrice: number;
  confirmedInterval: BranchBillingInterval;
  pay: "balance" | "card" | "later";
}): Promise<CreateBranchResult> {
  const ctx = await requireBranchOwner();
  await assertCanUse(ctx.storeId, FEATURE_KEYS.INVENTORY);

  const fields = cleanBranchFields(data);
  if ("error" in fields) return { ok: false, message: fields.error! };
  if (typeof data.requestId !== "string" || !REQUEST_ID.test(data.requestId)) return { ok: false, message: "طلب غير صالح — حدّث الصفحة وجرّب تاني" };
  if (!Number.isInteger(data.confirmedPrice) || !(data.confirmedInterval in BranchBillingInterval)) return { ok: false, message: "أكّد سعر الفرع الأول" };
  if (!["balance", "card", "later"].includes(data.pay)) return { ok: false, message: "طريقة الدفع مش معروفة" };

  // Make sure the main branch exists first so the new one is never the default by accident.
  await getDefaultBranch(ctx.storeId);

  let branchId: string;
  try {
    const { branch, created } = await openBranch({
      storeId: ctx.storeId,
      actorId: ctx.userId,
      requestId: data.requestId,
      name: fields.name,
      address: fields.address,
      phone: fields.phone,
      confirmedPrice: data.confirmedPrice,
      confirmedInterval: data.confirmedInterval,
    });
    branchId = branch.id;
    if (created) logSecurityEvent({ event: "BRANCH_CREATED", userId: ctx.userId, metadata: { storeId: ctx.storeId, branchId } });
    if (branch.billingStatus === BranchBillingStatus.FREE || !needsPayment(branch)) {
      revalidateBranches();
      return { ok: true, branchId, state: branch.isActive ? "active" : "pending", message: "الفرع اتضاف" };
    }
  } catch (error) {
    if (error instanceof BranchBillingError) return { ok: false, message: error.message, code: error.code === "PRICE_CHANGED" ? "PRICE_CHANGED" : undefined };
    throw error;
  }

  if (data.pay === "later") {
    revalidateBranches();
    return { ok: true, branchId, state: "pending", message: "الفرع اتضاف — هيشتغل أول ما تدفعه" };
  }

  try {
    const result = await settleBranchPayment(ctx.storeId, branchId, ctx.userId, data.pay);
    revalidateBranches();
    if (result.outcome === "card") return { ok: true, branchId, state: "pending", checkoutUrl: result.checkoutUrl, message: "بنفتح صفحة الدفع…" };
    if (result.outcome === "paid") return { ok: true, branchId, state: "active", message: PAYMENT_MESSAGES.paid };
    return { ok: true, branchId, state: "pending", message: `الفرع اتضاف بس لسه ما اتدفعش: ${PAYMENT_MESSAGES[result.outcome]}` };
  } catch (error) {
    revalidateBranches();
    if (error instanceof KashierStartError) return { ok: true, branchId, state: "pending", message: `الفرع اتضاف بس ${error.message}` };
    console.error("CreateBranchAction payment", error);
    return { ok: true, branchId, state: "pending", message: "الفرع اتضاف بس الدفع ما تمّش — ادفعه من قائمة الفروع" };
  }
}

/** Pays for a branch that waits for payment (or was stopped for it). Owner only. */
export async function PayBranchAction(branchId: string, method: "balance" | "card"): Promise<BranchResult & { checkoutUrl?: string }> {
  const ctx = await requireBranchOwner();
  if (typeof branchId !== "string" || (method !== "balance" && method !== "card")) return { ok: false, message: "طلب غير صالح" };
  try {
    const result = await settleBranchPayment(ctx.storeId, branchId, ctx.userId, method);
    revalidateBranches();
    if (result.outcome === "card") return { ok: true, checkoutUrl: result.checkoutUrl };
    if (result.outcome === "paid") return { ok: true, message: PAYMENT_MESSAGES.paid };
    return { ok: false, message: PAYMENT_MESSAGES[result.outcome] };
  } catch (error) {
    if (error instanceof KashierStartError) return { ok: false, message: error.message };
    console.error("PayBranchAction", error);
    return { ok: false, message: "مقدرناش نكمّل الدفع. جرّب تاني." };
  }
}

export async function UpdateBranchAction(
  branchId: string,
  data: { name?: string; address?: string; phone?: string; isActive?: boolean },
): Promise<BranchResult> {
  // A manager with branches.edit renames the branches they work in; turning a
  // branch on or off stays the owner's.
  const ctx = await requireBranchAccess("branches.edit");
  if (data.isActive !== undefined && !ctx.isOwner) return { ok: false, message: "إيقاف وتشغيل الفروع لصاحب المتجر بس" };

  const branch = await prisma.branch.findFirst({
    where: { id: branchId, storeId: ctx.storeId, ...(ctx.isOwner || ctx.access.allBranches ? {} : { id: { in: ctx.access.assignedBranchIds } }) },
    select: { name: true, address: true, phone: true, isDefault: true, isActive: true, billingStatus: true, billingInterval: true, paidUntil: true },
  });
  if (!branch) return { ok: false, message: "الفرع غير موجود" };

  let name: string | undefined;
  if (data.name !== undefined) {
    const fields = cleanBranchFields({ name: data.name });
    if ("error" in fields) return { ok: false, message: fields.error! };
    name = fields.name;
  }

  let billing: { billingStatus?: BranchBillingStatus } = {};
  if (data.isActive === false && branch.isActive) {
    if (branch.isDefault) return { ok: false, message: "لا يمكن إيقاف الفرع الرئيسي — اختار فرع رئيسي تاني الأول" };
    const openShifts = await prisma.posShift.count({ where: { branchId, status: PosShiftStatus.OPEN } });
    if (openShifts) return { ok: false, message: `في ${openShifts} وردية مفتوحة في الفرع ده — لازم تتقفل الأول` };
    // A monthly branch that is switched off stops renewing; it can come back until its paid month ends.
    if (branch.billingInterval === BranchBillingInterval.MONTHLY && branch.billingStatus === BranchBillingStatus.ACTIVE) {
      billing = { billingStatus: BranchBillingStatus.CANCELED };
    }
  }
  if (data.isActive === true && !branch.isActive) {
    if (!billingAllowsActive(branch)) return { ok: false, message: "الفرع ده لسه ما اتدفعش — ادفعه عشان يشتغل" };
    if (branch.billingStatus === BranchBillingStatus.CANCELED) billing = { billingStatus: BranchBillingStatus.ACTIVE };
  }

  const changes = {
    ...(name ? { name } : {}),
    ...(data.address !== undefined ? { address: data.address?.trim().slice(0, 200) || null } : {}),
    ...(data.phone !== undefined ? { phone: data.phone?.trim().slice(0, 30) || null } : {}),
    ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    ...billing,
  };
  await prisma.branch.update({ where: { id: branchId }, data: changes });

  await recordStoreAudit({
    storeId: ctx.storeId,
    actorId: ctx.userId,
    action: "branch.updated",
    resourceType: "branch",
    resourceId: branchId,
    branchId,
    before: {
      ...(name ? { name: branch.name } : {}),
      ...(data.address !== undefined ? { address: branch.address } : {}),
      ...(data.phone !== undefined ? { phone: branch.phone } : {}),
      ...(data.isActive !== undefined ? { isActive: branch.isActive } : {}),
      ...(billing.billingStatus ? { billingStatus: branch.billingStatus } : {}),
    },
    after: changes,
  });

  if (data.isActive !== undefined && data.isActive !== branch.isActive) {
    logSecurityEvent({
      event: data.isActive ? "BRANCH_ACTIVATED" : "BRANCH_DEACTIVATED",
      userId: ctx.userId,
      metadata: { storeId: ctx.storeId, branchId },
    });
  }

  revalidateBranches();
  return { ok: true, message: data.isActive === undefined ? "اتحفظ" : data.isActive ? "الفرع اشتغل" : "الفرع اتوقف" };
}

export async function SetDefaultBranchAction(branchId: string): Promise<BranchResult> {
  const ctx = await requireBranchOwner();

  const branch = await prisma.branch.findFirst({
    where: { id: branchId, storeId: ctx.storeId },
    select: { isActive: true, billingInterval: true, billingStatus: true },
  });
  if (!branch) return { ok: false, message: "الفرع غير موجود" };
  if (!branch.isActive) return { ok: false, message: "فعّل الفرع الأول" };
  // The main branch can never be switched off for an unpaid month.
  if (branch.billingInterval === BranchBillingInterval.MONTHLY && branch.billingStatus !== BranchBillingStatus.FREE) {
    return { ok: false, message: "فرع باشتراك شهري ما ينفعش يبقى الفرع الرئيسي" };
  }

  await prisma.$transaction([
    prisma.branch.updateMany({
      where: { storeId: ctx.storeId, isDefault: true },
      data: { isDefault: false },
    }),
    prisma.branch.update({
      where: { id: branchId },
      data: { isDefault: true },
    }),
  ]);

  revalidateBranches();
  return { ok: true, message: "بقى الفرع الرئيسي" };
}

/**
 * Only a branch with no history and no stock can be deleted; anything else is
 * deactivated instead so sales, shifts and movements keep their branch.
 */
export async function DeleteBranchAction(branchId: string): Promise<BranchResult> {
  const ctx = await requireBranchOwner();

  const branch = await prisma.branch.findFirst({
    where: { id: branchId, storeId: ctx.storeId },
    select: {
      name: true,
      isDefault: true,
      _count: {
        select: { shifts: true, orders: true, posReturns: true, movements: true, purchaseOrders: true, adjustments: true, transfersFrom: true, transfersTo: true, charges: true },
      },
    },
  });
  if (!branch) return { ok: false, message: "الفرع غير موجود" };
  if (branch.isDefault) return { ok: false, message: "لا يمكن حذف الفرع الافتراضي" };
  // A paid branch keeps its payment history: it is switched off instead.
  if (branch._count.charges > 0) return { ok: false, message: "الفرع ده عليه مدفوعات — اقفله (إيقاف) بدل الحذف عشان سجل الدفع يفضل محفوظ" };

  const hasHistory = Object.values(branch._count).some((n) => n > 0);
  const stocked = await prisma.branchInventory.count({ where: { branchId, quantity: { not: 0 } } });
  if (hasHistory || stocked) {
    return { ok: false, message: "الفرع ده عليه حركات أو مخزون — اقفله (إيقاف) بدل الحذف عشان السجل يفضل محفوظ" };
  }

  await prisma.branch.delete({ where: { id: branchId } });

  logSecurityEvent({ event: "BRANCH_DELETED", userId: ctx.userId, metadata: { storeId: ctx.storeId, branchId } });
  await recordStoreAudit({ storeId: ctx.storeId, actorId: ctx.userId, action: "branch.deleted", resourceType: "branch", resourceId: branchId, before: { name: branch.name } });
  revalidateBranches();
  return { ok: true, message: "الفرع اتمسح" };
}

/** Every branch payment of the store, newest first (owner only). */
export async function GetBranchPaymentsAction(input: { page?: number; branchId?: string } = {}) {
  const ctx = await requireBranchOwner();
  const pageSize = 25;
  const where = { storeId: ctx.storeId, ...(input.branchId ? { branchId: input.branchId } : {}) };
  const [total, sum, branches] = await Promise.all([
    prisma.branchCharge.count({ where }),
    prisma.branchCharge.aggregate({ where: { storeId: ctx.storeId }, _sum: { amount: true } }),
    prisma.branch.findMany({
      where: { storeId: ctx.storeId, billingStatus: { not: BranchBillingStatus.FREE } },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, isActive: true, billingStatus: true, billingInterval: true, billingPrice: true, paidUntil: true, isDefault: true },
    }),
  ]);
  const page = Math.min(Math.max(1, Math.floor(input.page ?? 1)), Math.max(1, Math.ceil(total / pageSize)));
  const rows = await prisma.branchCharge.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      period: true,
      amount: true,
      interval: true,
      periodStart: true,
      periodEnd: true,
      createdAt: true,
      topupRequestId: true,
      paidById: true,
      branch: { select: { id: true, name: true } },
    },
  });
  const payerIds = [...new Set(rows.map((r) => r.paidById).filter((id): id is string => !!id))];
  const payers = payerIds.length
    ? await prisma.user.findMany({ where: { id: { in: payerIds } }, select: { id: true, name: true, email: true } })
    : [];
  const payerName = new Map(payers.map((u) => [u.id, u.name || u.email]));

  return {
    page,
    pageSize,
    total,
    totalPaid: sum._sum.amount ?? 0,
    pricing: branchPricing(),
    branches: branches.map((b) => ({ ...b, state: billingState(b) })),
    rows: rows.map((r) => ({ ...r, paidBy: r.paidById ? (payerName.get(r.paidById) ?? null) : null })),
  };
}
