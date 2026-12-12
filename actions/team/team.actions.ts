"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, type StoreRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications/in-app";
import { logSecurityEvent } from "@/lib/auth/security-log";
import { assertCanUse, entitlementErrorMessage, FEATURE_KEYS, isEntitlementError } from "@/lib/entitlements";
import { getDashboardStoreFor, type StoreContext } from "@/lib/store/store-guard";
import { can, effectivePermissions, type MemberPermission, type StorePermission } from "@/lib/store/permissions";
import { AWAITING_OWNER } from "@/lib/inventory/transfer-workflow";
import { canManageMember, type GrantRequest, type TeamActor } from "@/lib/team/rules";
import {
  TeamError,
  createStaffAccount,
  inviteMember,
  removeMember,
  resetStaffPassword,
  setMemberActive,
  toTarget,
  updateMemberAccess,
} from "@/lib/team/service";

export type TeamResult<T = object> = ({ ok: true; message: string } & T) | { ok: false; message: string; code?: TeamError["code"] };

/** What the team forms send: role + (for a custom set) the picked keys + branches. Re-checked on the server. */
export type AccessInput = {
  role: StoreRole;
  permissions?: string[];
  customPermissions?: boolean;
  allBranches: boolean;
  branchIds: string[];
};

function toGrant(input: AccessInput | undefined): GrantRequest {
  return {
    role: input?.role as StoreRole,
    permissions: Array.isArray(input?.permissions) ? input.permissions : [],
    customPermissions: Boolean(input?.customPermissions),
    allBranches: input?.allBranches !== false,
    branchIds: Array.isArray(input?.branchIds) ? input.branchIds : [],
  };
}

function actorOf(ctx: StoreContext): TeamActor {
  return { userId: ctx.userId, isOwner: ctx.isOwner, permissions: ctx.permissions, branchIds: ctx.isOwner ? null : ctx.branchIds };
}

async function requireTeam(permission: StorePermission) {
  const ctx = await getDashboardStoreFor(permission);
  if (!ctx) throw new TeamError("مش مسموحلك تعمل ده في الفريق", "DENIED");
  return { ctx, actor: actorOf(ctx) };
}

function fail(error: unknown): { ok: false; message: string; code?: TeamError["code"] } {
  if (error instanceof TeamError) return { ok: false, message: error.message, code: error.code };
  if (isEntitlementError(error)) return { ok: false, message: entitlementErrorMessage(error), code: "LIMIT" };
  console.error("[team]", error);
  return { ok: false, message: "حصلت مشكلة — جرّب تاني" };
}

function revalidateTeam(memberId?: string) {
  revalidatePath("/dashboard/team");
  if (memberId) revalidatePath(`/dashboard/team/${memberId}`);
}

const appUrl = () => process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// ── Writes ───────────────────────────────────────────────────────────────────

export async function CreateStaffAccountAction(input: {
  name: string;
  email: string;
  password: string;
  access: AccessInput;
}): Promise<TeamResult<{ memberId: string }>> {
  try {
    const { ctx, actor } = await requireTeam("team.create");
    await assertCanUse(ctx.storeId, FEATURE_KEYS.TEAM_MEMBERS);
    const { memberId, userId } = await createStaffAccount({
      storeId: ctx.storeId,
      actor,
      name: input?.name,
      email: input?.email,
      password: input?.password,
      access: toGrant(input?.access),
    });
    logSecurityEvent({ event: "ROLE_CHANGED", userId: ctx.userId, metadata: { action: "staff_account_created", storeId: ctx.storeId, memberUserId: userId } });
    revalidateTeam();
    return { ok: true, message: "اتعمل الحساب. ابعت للشخص الإيميل وكلمة السر عشان يدخل.", memberId };
  } catch (error) {
    return fail(error);
  }
}

export async function InviteTeamMemberAction(input: { email: string; access: AccessInput }): Promise<TeamResult<{ invitationUrl: string }>> {
  try {
    const { ctx, actor } = await requireTeam("team.create");
    await assertCanUse(ctx.storeId, FEATURE_KEYS.TEAM_MEMBERS);
    const { invitationId, existingUserId } = await inviteMember({ storeId: ctx.storeId, actor, email: input?.email, access: toGrant(input?.access) });
    const invitationUrl = `${appUrl()}/dashboard/invitation/${invitationId}`;
    if (existingUserId) {
      const store = await prisma.store.findUnique({ where: { id: ctx.storeId }, select: { name: true } });
      await createNotification({
        userId: existingUserId,
        type: NotificationType.STORE_INVITATION,
        title: "دعوة للانضمام إلى متجر",
        message: `اتدعيت تشتغل في متجر ${store?.name ?? ""}`,
        href: invitationUrl,
      });
    }
    revalidateTeam();
    return { ok: true, message: "اتعمل لينك الدعوة", invitationUrl };
  } catch (error) {
    return fail(error);
  }
}

export async function UpdateMemberAccessAction(memberId: string, input: { name?: string; access: AccessInput }): Promise<TeamResult> {
  try {
    const { ctx, actor } = await requireTeam("team.permissions");
    await updateMemberAccess({ storeId: ctx.storeId, actor, memberId, access: toGrant(input?.access), name: input?.name });
    const member = await prisma.storeMember.findUnique({ where: { id: memberId }, select: { userId: true } });
    if (member) {
      await createNotification({
        userId: member.userId,
        type: NotificationType.SYSTEM,
        title: "صلاحياتك في المتجر اتغيرت",
        message: "صاحب المتجر أو المدير غيّر صلاحياتك أو الفروع اللي بتشتغل فيها.",
        href: "/dashboard",
      });
    }
    logSecurityEvent({ event: "ROLE_CHANGED", userId: ctx.userId, metadata: { action: "member_access_changed", storeId: ctx.storeId, memberId } });
    revalidateTeam(memberId);
    return { ok: true, message: "اتحفظت الصلاحيات" };
  } catch (error) {
    return fail(error);
  }
}

export async function SetMemberActiveAction(memberId: string, active: boolean): Promise<TeamResult> {
  try {
    const { ctx, actor } = await requireTeam("team.deactivate");
    await setMemberActive({ storeId: ctx.storeId, actor, memberId, active: active === true });
    logSecurityEvent({
      event: "ROLE_CHANGED",
      userId: ctx.userId,
      metadata: { action: active ? "member_activated" : "member_deactivated", storeId: ctx.storeId, memberId },
    });
    revalidateTeam(memberId);
    return { ok: true, message: active ? "الحساب رجع يشتغل" : "الحساب اتوقف ومش هيقدر يدخل المتجر" };
  } catch (error) {
    return fail(error);
  }
}

export async function ResetMemberPasswordAction(memberId: string, password: string): Promise<TeamResult> {
  try {
    const { ctx, actor } = await requireTeam("team.edit");
    await resetStaffPassword({ storeId: ctx.storeId, actor, memberId, password });
    logSecurityEvent({ event: "PASSWORD_CHANGED", userId: ctx.userId, metadata: { action: "staff_password_reset", storeId: ctx.storeId, memberId } });
    revalidateTeam(memberId);
    return { ok: true, message: "اتغيرت كلمة السر واتقفلت كل الأجهزة اللي كان فاتح منها" };
  } catch (error) {
    return fail(error);
  }
}

export async function RemoveMemberAction(memberId: string): Promise<TeamResult> {
  try {
    const { ctx, actor } = await requireTeam("team.deactivate");
    const { userId } = await removeMember({ storeId: ctx.storeId, actor, memberId });
    const store = await prisma.store.findUnique({ where: { id: ctx.storeId }, select: { name: true } });
    await createNotification({
      userId,
      type: NotificationType.MEMBER_REMOVED,
      title: "اتشلت من فريق المتجر",
      message: `مبقتش في فريق متجر ${store?.name ?? ""}`,
      href: "/dashboard",
    });
    logSecurityEvent({ event: "SESSION_REVOKED", userId: ctx.userId, metadata: { action: "remove_member", removedUserId: userId, storeId: ctx.storeId } });
    revalidateTeam();
    return { ok: true, message: "اتشال من الفريق" };
  } catch (error) {
    return fail(error);
  }
}

export async function CancelTeamInvitationAction(invitationId: string): Promise<TeamResult> {
  try {
    const { ctx } = await requireTeam("team.create");
    const updated = await prisma.storeInvitation.updateMany({
      where: { id: typeof invitationId === "string" ? invitationId : "", storeId: ctx.storeId, acceptedAt: null, declinedAt: null },
      data: { declinedAt: new Date() },
    });
    if (!updated.count) throw new TeamError("الدعوة مش موجودة", "NOT_FOUND");
    revalidateTeam();
    return { ok: true, message: "اتلغت الدعوة" };
  } catch (error) {
    return fail(error);
  }
}

/** Hands the store to a member; the old owner stays as a manager of every branch. Owner only. */
export async function TransferOwnershipAction(memberId: string): Promise<TeamResult> {
  try {
    const { ctx } = await requireTeam("store.ownership");
    const target = await prisma.storeMember.findFirst({
      where: { id: typeof memberId === "string" ? memberId : "", storeId: ctx.storeId, isActive: true },
      select: { id: true, userId: true, user: { select: { managedByStoreId: true } } },
    });
    if (!target) throw new TeamError("العضو مش موجود", "NOT_FOUND");
    if (target.userId === ctx.userId) throw new TeamError("إنت صاحب المتجر بالفعل");
    // A staff account belongs to the store; owning it would make the store own itself.
    if (target.user.managedByStoreId === ctx.storeId) throw new TeamError("حساب الموظف اللي المتجر عامله مينفعش يبقى صاحب المتجر");

    await prisma.$transaction(async (tx) => {
      await tx.store.update({ where: { id: ctx.storeId }, data: { userId: target.userId } });
      await tx.storeMember.delete({ where: { id: target.id } });
      await tx.storeMember.upsert({
        where: { userId_storeId: { userId: ctx.userId, storeId: ctx.storeId } },
        create: { userId: ctx.userId, storeId: ctx.storeId, role: "STORE_MANAGER", allBranches: true },
        update: { role: "STORE_MANAGER", customPermissions: false, permissions: [], allBranches: true, isActive: true, deactivatedAt: null },
      });
      await tx.storeAuditLog.create({
        data: { storeId: ctx.storeId, actorId: ctx.userId, action: "member.updated", resourceType: "store", resourceId: ctx.storeId, metadata: { ownershipTo: target.userId } },
      });
    });
    const store = await prisma.store.findUnique({ where: { id: ctx.storeId }, select: { name: true } });
    await createNotification({
      userId: target.userId,
      type: NotificationType.OWNERSHIP_TRANSFERRED,
      title: "بقيت صاحب المتجر",
      message: `ملكية متجر ${store?.name ?? ""} اتنقلت ليك`,
      href: "/dashboard",
    });
    logSecurityEvent({ event: "ROLE_CHANGED", userId: ctx.userId, metadata: { action: "transfer_ownership", toUserId: target.userId, storeId: ctx.storeId } });
    revalidateTeam();
    return { ok: true, message: "اتنقلت الملكية" };
  } catch (error) {
    return fail(error);
  }
}

// ── Reads ────────────────────────────────────────────────────────────────────

type BranchRef = { id: string; name: string; isActive: boolean; isDefault: boolean };

/** A member a branch-limited teammate may see: someone who works in one of their branches. */
function visibleTo(actor: TeamActor, m: { allBranches: boolean; branchIds: string[] }) {
  if (actor.branchIds === null) return true;
  if (m.allBranches) return true;
  return m.branchIds.some((id) => actor.branchIds!.includes(id));
}

export async function GetTeamOverviewAction() {
  const { ctx, actor } = await requireTeam("team.view");
  const [store, rows, branches, invitations, awaitingTransfers] = await Promise.all([
    prisma.store.findUniqueOrThrow({
      where: { id: ctx.storeId },
      select: { name: true, user: { select: { id: true, name: true, email: true, lastLoginAt: true } } },
    }),
    prisma.storeMember.findMany({
      where: { storeId: ctx.storeId },
      orderBy: [{ isActive: "desc" }, { joinedAt: "asc" }],
      select: {
        id: true,
        userId: true,
        role: true,
        permissions: true,
        customPermissions: true,
        isActive: true,
        allBranches: true,
        joinedAt: true,
        branches: { select: { branchId: true } },
        user: { select: { name: true, email: true, lastLoginAt: true, managedByStoreId: true } },
      },
    }),
    prisma.branch.findMany({
      where: { storeId: ctx.storeId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      select: { id: true, name: true, isActive: true, isDefault: true },
    }),
    can(ctx, "team.create")
      ? prisma.storeInvitation.findMany({
          where: { storeId: ctx.storeId, acceptedAt: null, declinedAt: null, expiresAt: { gt: new Date() } },
          orderBy: { createdAt: "desc" },
          select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
        })
      : Promise.resolve([]),
    ctx.isOwner || can(ctx, "inventory.transfer")
      ? prisma.stockTransfer.count({ where: { storeId: ctx.storeId, status: { in: AWAITING_OWNER } } })
      : Promise.resolve(0),
  ]);

  const members = rows
    .map((m) => {
      const target = toTarget(m);
      return {
        id: m.id,
        userId: m.userId,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        isActive: m.isActive,
        joinedAt: m.joinedAt,
        lastLoginAt: m.user.lastLoginAt,
        managed: m.user.managedByStoreId === ctx.storeId,
        allBranches: m.allBranches,
        branchIds: target.branchIds,
        permissionCount: effectivePermissions({ ...target, isActive: true }).length,
        customized: m.customPermissions,
        isMe: m.userId === ctx.userId,
        canManage: canManageMember(actor, target).ok,
      };
    })
    .filter((m) => visibleTo(actor, m));

  const active = members.filter((m) => m.isActive);
  const byBranch = branches.map((b) => ({
    ...b,
    people: active.filter((m) => m.allBranches || m.branchIds.includes(b.id)).length,
  }));

  return {
    isOwner: ctx.isOwner,
    myUserId: ctx.userId,
    can: {
      create: can(ctx, "team.create"),
      edit: can(ctx, "team.permissions"),
      deactivate: can(ctx, "team.deactivate"),
      activity: ctx.isOwner,
      transfers: ctx.isOwner || can(ctx, "inventory.transfer") || can(ctx, "inventory.receive"),
    },
    owner: store.user,
    members,
    invitations: invitations.map((i) => ({ ...i, url: `${appUrl()}/dashboard/invitation/${i.id}` })),
    branches: branches as BranchRef[],
    stats: {
      total: members.length + 1,
      active: active.length + 1,
      managers: active.filter((m) => m.role === "STORE_MANAGER").length,
      suspended: members.length - active.length,
      awaitingTransfers,
      byBranch,
    },
  };
}

/** The branches and permissions this person may hand out (the forms lock the rest). */
export async function GetTeamFormDataAction() {
  const { ctx } = await requireTeam("team.view");
  const branches = await prisma.branch.findMany({
    where: { storeId: ctx.storeId, ...(ctx.isOwner || ctx.branchIds === null ? {} : { id: { in: ctx.branchIds } }) },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: { id: true, name: true, isActive: true, isDefault: true },
  });
  return {
    isOwner: ctx.isOwner,
    /** null = every permission (the owner). */
    grantable: ctx.isOwner ? null : (ctx.permissions as MemberPermission[]),
    allBranchesAllowed: ctx.isOwner || ctx.branchIds === null,
    branches,
    canCreate: can(ctx, "team.create"),
  };
}

export async function GetTeamMemberAction(memberId: string) {
  const { ctx, actor } = await requireTeam("team.view");
  const row = await prisma.storeMember.findFirst({
    where: { id: typeof memberId === "string" ? memberId : "", storeId: ctx.storeId },
    select: {
      id: true,
      userId: true,
      role: true,
      permissions: true,
      customPermissions: true,
      isActive: true,
      deactivatedAt: true,
      allBranches: true,
      joinedAt: true,
      addedById: true,
      branches: { select: { branchId: true } },
      user: { select: { name: true, email: true, lastLoginAt: true, managedByStoreId: true, createdAt: true } },
    },
  });
  if (!row) return null;
  const target = toTarget(row);
  if (!visibleTo(actor, { allBranches: row.allBranches, branchIds: target.branchIds })) return null;

  const manage = canManageMember(actor, target);
  const managed = row.user.managedByStoreId === ctx.storeId;
  const seesActivity = ctx.isOwner || manage.ok;
  const [addedBy, activity] = await Promise.all([
    row.addedById ? prisma.user.findUnique({ where: { id: row.addedById }, select: { name: true, email: true } }) : null,
    seesActivity
      ? prisma.storeAuditLog.findMany({
          where: { storeId: ctx.storeId, OR: [{ actorId: row.userId }, { resourceType: "member", resourceId: row.id }] },
          orderBy: { createdAt: "desc" },
          take: 25,
          select: { id: true, action: true, resourceType: true, resourceId: true, createdAt: true, actor: { select: { name: true, email: true } } },
        })
      : Promise.resolve([]),
  ]);

  return {
    id: row.id,
    userId: row.userId,
    name: row.user.name,
    email: row.user.email,
    role: row.role,
    isActive: row.isActive,
    deactivatedAt: row.deactivatedAt,
    joinedAt: row.joinedAt,
    lastLoginAt: row.user.lastLoginAt,
    managed,
    addedBy,
    customPermissions: row.customPermissions,
    rawPermissions: row.permissions,
    permissions: effectivePermissions({ ...target, isActive: true }),
    allBranches: row.allBranches,
    branchIds: target.branchIds,
    isMe: row.userId === ctx.userId,
    reason: manage.ok ? null : manage.reason,
    can: {
      edit: manage.ok && can(ctx, "team.permissions"),
      deactivate: manage.ok && can(ctx, "team.deactivate"),
      resetPassword: manage.ok && ctx.isOwner && managed,
      transferOwnership: ctx.isOwner && !managed && row.isActive,
    },
    activity: activity.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
  };
}

const ACTIVITY_TYPES = ["member", "invitation", "transfer", "product", "inventory", "branch", "pos", "order"] as const;

/** The store's activity log (owner only): who did what, newest first. */
export async function GetStoreActivityAction(filters: { page?: number; actorId?: string; type?: string } = {}) {
  const { ctx } = await requireTeam("store.ownership");
  const pageSize = 30;
  const type = ACTIVITY_TYPES.includes(filters.type as (typeof ACTIVITY_TYPES)[number]) ? filters.type : undefined;
  const where = {
    storeId: ctx.storeId,
    ...(typeof filters.actorId === "string" && filters.actorId ? { actorId: filters.actorId } : {}),
    ...(type ? { resourceType: type } : {}),
  };
  const total = await prisma.storeAuditLog.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(Number(filters.page) || 1, 1), totalPages);
  const [rows, branches, people] = await Promise.all([
    prisma.storeAuditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        action: true,
        resourceType: true,
        resourceId: true,
        branchId: true,
        before: true,
        after: true,
        createdAt: true,
        actor: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.branch.findMany({ where: { storeId: ctx.storeId }, select: { id: true, name: true } }),
    prisma.storeAuditLog.findMany({
      where: { storeId: ctx.storeId, actorId: { not: null } },
      distinct: ["actorId"],
      select: { actor: { select: { id: true, name: true, email: true } } },
      take: 100,
    }),
  ]);
  const branchName = new Map(branches.map((b) => [b.id, b.name]));
  return {
    page,
    pageSize,
    total,
    rows: rows.map((r) => ({ ...r, branchName: r.branchId ? (branchName.get(r.branchId) ?? null) : null })),
    people: people.flatMap((p) => (p.actor ? [p.actor] : [])),
    types: ACTIVITY_TYPES,
  };
}
