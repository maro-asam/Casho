import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { can, effectivePermissions, type MemberPermission, type StorePermission } from "./permissions";

export type StoreContext = {
  userId: string;
  storeId: string;
  role: import("@prisma/client").StoreRole;
  isOwner: boolean;
  /** What this user may do here (lib/store/permissions.ts). Empty for the owner, who may do everything. */
  permissions: MemberPermission[];
  /** Branches a member is limited to; null = every branch (the owner, or a member with allBranches). */
  branchIds: string[] | null;
};

/** Only active memberships count: a suspended member has no access to the store at all. */
const memberSelect = {
  role: true,
  permissions: true,
  customPermissions: true,
  isActive: true,
  allBranches: true,
  branches: { select: { branchId: true } },
} as const;

type MemberRow = {
  role: import("@prisma/client").StoreRole;
  permissions: string[];
  customPermissions: boolean;
  isActive: boolean;
  allBranches: boolean;
  branches: { branchId: string }[];
};

function ownerContext(userId: string, storeId: string): StoreContext {
  return { userId, storeId, role: "STORE_OWNER", isOwner: true, permissions: [], branchIds: null };
}

function memberContext(userId: string, storeId: string, member: MemberRow): StoreContext {
  return {
    userId,
    storeId,
    role: member.role,
    isOwner: false,
    permissions: effectivePermissions(member),
    branchIds: member.allBranches ? null : member.branches.map((b) => b.branchId),
  };
}

/**
 * The store the user picked to work in (an employee also owns the store created at
 * sign-up). Only a preference — it is re-validated against ownership/membership.
 */
export const ACTIVE_STORE_COOKIE = "activeStore";

/**
 * The store a user works in and their role in it.
 * POS (`usePicked`): the store they picked, whichever it is.
 * Dashboard: a store they picked that they're a member of (the account
 * menu's store switcher), else the store they own, else the store they were
 * added to first. A picked store they own is ignored there, so the owner's
 * pages — which look their store up by owner — always see the same store.
 */
async function resolveWorkspace(userId: string, picked: string | undefined, surface: "pos" | "dashboard"): Promise<StoreContext | null> {
  if (picked) {
    const ctx = await resolveStoreAccess(userId, picked);
    if (ctx && (surface === "pos" || !ctx.isOwner)) return ctx;
  }

  const ownedStore = await prisma.store.findFirst({ where: { userId }, select: { id: true } });
  if (ownedStore) return ownerContext(userId, ownedStore.id);

  const membership = await prisma.storeMember.findFirst({
    where: { userId, isActive: true },
    select: { storeId: true, ...memberSelect },
    orderBy: { joinedAt: "asc" },
  });
  return membership ? memberContext(userId, membership.storeId, membership) : null;
}

/**
 * Finds the store the current user works in (see resolveWorkspace) and their
 * role there. Redirects to /login if unauthenticated, /dashboard if no store.
 */
export async function requireStoreContext({ usePicked = false }: { usePicked?: boolean } = {}): Promise<StoreContext> {
  const session = await getCurrentSession();
  if (!session?.user) redirect("/login");
  const ctx = usePicked ? await resolveWorkspace(session.user.id, await pickedStoreId(), "pos") : await getDashboardContext();
  if (!ctx) redirect("/dashboard");
  return ctx;
}

async function pickedStoreId() {
  return (await cookies()).get(ACTIVE_STORE_COOKIE)?.value;
}

/**
 * The store the dashboard opens for the signed-in user and their role in it,
 * once per request. Null when signed out or without any store.
 */
export const getDashboardContext = cache(async (): Promise<StoreContext | null> => {
  const session = await getCurrentSession();
  if (!session?.user) return null;
  return resolveWorkspace(session.user.id, await pickedStoreId(), "dashboard");
});

/** Thrown by dashboard actions the user's role may not run. */
export class StoreAccessError extends Error {
  constructor(message = "مش مسموحلك تعمل ده في المتجر ده") {
    super(message);
    this.name = "StoreAccessError";
  }
}

/** The dashboard's store when the user has `permission` there (the owner has all), else null. */
export async function getDashboardStoreFor(permission: StorePermission): Promise<StoreContext | null> {
  const ctx = await getDashboardContext();
  if (!ctx || !can(ctx, permission)) return null;
  return ctx;
}

/** Like getDashboardStoreFor, for server actions: throws StoreAccessError instead of null. */
export async function requireDashboardStore(permission: StorePermission): Promise<StoreContext> {
  const ctx = await getDashboardStoreFor(permission);
  if (!ctx) throw new StoreAccessError();
  return ctx;
}

/**
 * For dashboard actions handed a store id (`MustOwnStore(storeId, userId)` in
 * the sections a team member opens): the user's access to that store when their
 * role there has `permission` — the owner has all. Throws StoreAccessError otherwise.
 */
export async function requireStoreAccess(storeId: string, permission: StorePermission): Promise<StoreContext> {
  const session = await getCurrentSession();
  const ctx = session?.user && typeof storeId === "string" ? await resolveStoreAccess(session.user.id, storeId) : null;
  if (!ctx || !can(ctx, permission)) throw new StoreAccessError();
  return ctx;
}

/** requireStoreAccess, then the store's id, slug and name — what MustOwnStore returned. */
export async function mustWorkInStore(storeId: string, permission: StorePermission) {
  await requireStoreAccess(storeId, permission);
  return prisma.store.findUniqueOrThrow({ where: { id: storeId }, select: { id: true, slug: true, name: true } });
}

/**
 * Prisma `where` for "the dashboard's store, if this role may do `permission`
 * there". Drop-in for the owner lookup `{ userId }`: without access it matches
 * no store, so the caller's existing not-found path runs.
 */
export async function dashboardStoreWhere(permission: StorePermission): Promise<{ id: string }> {
  const ctx = await getDashboardStoreFor(permission);
  return { id: ctx?.storeId ?? "00000000-0000-0000-0000-000000000000" };
}

/**
 * Requires the current user to have a specific permission in a store.
 * Checks ownership first (Store.userId), then an active StoreMember.
 */
export async function requireStorePermission(storeId: string, permission: StorePermission): Promise<StoreContext> {
  const session = await getCurrentSession();
  if (!session?.user) redirect("/login");
  const ctx = await resolveStoreAccess(session.user.id, storeId);
  if (!ctx || !can(ctx, permission)) redirect("/dashboard");
  return ctx;
}

/**
 * Returns the store context without redirecting — useful for conditional UI.
 * Returns null if the user has no access to this store.
 */
export async function getStoreMembership(storeId: string): Promise<StoreContext | null> {
  const session = await getCurrentSession();
  if (!session?.user) return null;
  return resolveStoreAccess(session.user.id, storeId);
}

export async function resolveStoreAccess(userId: string, storeId: string): Promise<StoreContext | null> {
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { userId: true } });
  if (!store) return null;
  if (store.userId === userId) return ownerContext(userId, storeId);
  const membership = await prisma.storeMember.findUnique({
    where: { userId_storeId: { userId, storeId } },
    select: memberSelect,
  });
  return membership?.isActive ? memberContext(userId, storeId, membership) : null;
}

/** Stores the current user can work in (owned first, then memberships). */
export async function listUserStores(userId: string) {
  const [owned, memberships] = await Promise.all([
    prisma.store.findMany({ where: { userId }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
    prisma.storeMember.findMany({
      where: { userId, isActive: true },
      select: { role: true, store: { select: { id: true, name: true } } },
      orderBy: { joinedAt: "asc" },
    }),
  ]);
  return [
    ...owned.map((s) => ({ ...s, isOwner: true })),
    ...memberships.filter((m) => !owned.some((o) => o.id === m.store.id)).map((m) => ({ ...m.store, isOwner: false })),
  ];
}

export async function canUseStore(userId: string, storeId: string) {
  return (await resolveStoreAccess(userId, storeId)) !== null;
}

/**
 * Orders a member limited to some branches may see: those branches' sales plus
 * the online orders (which belong to no branch). {} for everyone else.
 */
export function orderBranchWhere(ctx: Pick<StoreContext, "branchIds">): { OR?: ({ branchId: null } | { branchId: { in: string[] } })[] } {
  return ctx.branchIds ? { OR: [{ branchId: null }, { branchId: { in: ctx.branchIds } }] } : {};
}

/** The dashboard's orders filter for the current user (see orderBranchWhere), with the store. */
export async function dashboardOrderScope(permission: StorePermission = "orders.view") {
  const ctx = await getDashboardStoreFor(permission);
  return ctx ? { ctx, where: { storeId: ctx.storeId, ...orderBranchWhere(ctx) } } : null;
}
