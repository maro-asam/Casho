// ─────────────────────────────────────────────────────────────────────────────
//  A store's team: the writes (lib/team/rules.ts decides who may do what)
//
//  Every function takes the store and the actor from the caller's session
//  (actions/team/team.actions.ts) — never from the browser — re-checks the
//  rules against the rows as they are now, and writes the change and its
//  StoreAuditLog row in one transaction. Passwords are only ever hashed
//  (argon2id) and never logged or returned.
// ─────────────────────────────────────────────────────────────────────────────

import crypto from "crypto";
import { Prisma, type StoreRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { recordStoreAudit } from "@/lib/audit/store-audit";
import { effectivePermissions } from "@/lib/store/permissions";
import { canManageMember, checkGrant, passwordProblem, type CleanGrant, type GrantRequest, type TeamActor, type TeamTarget } from "./rules";

export class TeamError extends Error {
  constructor(
    message: string,
    readonly code: "DENIED" | "NOT_FOUND" | "INVALID" | "EMAIL_TAKEN" | "LIMIT" = "INVALID",
  ) {
    super(message);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVITE_DAYS = 7;

export function normalizeEmail(value: unknown): string {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) throw new TeamError("اكتب إيميل صحيح");
  return email;
}

function cleanName(value: unknown): string {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2) throw new TeamError("اكتب اسم الشخص");
  if (name.length > 80) throw new TeamError("الاسم طويل أوي");
  return name;
}

const memberSelect = {
  id: true,
  userId: true,
  storeId: true,
  role: true,
  permissions: true,
  customPermissions: true,
  isActive: true,
  allBranches: true,
  branches: { select: { branchId: true } },
  user: { select: { id: true, name: true, email: true, managedByStoreId: true } },
} satisfies Prisma.StoreMemberSelect;

type MemberRow = Prisma.StoreMemberGetPayload<{ select: typeof memberSelect }>;

export function toTarget(row: Pick<MemberRow, "userId" | "role" | "permissions" | "customPermissions" | "isActive" | "allBranches" | "branches">): TeamTarget {
  return {
    userId: row.userId,
    role: row.role,
    permissions: row.permissions,
    customPermissions: row.customPermissions,
    isActive: row.isActive,
    allBranches: row.allBranches,
    branchIds: row.branches.map((b) => b.branchId),
  };
}

/** What a member can do, as stored in the audit log's before/after. */
function accessSnapshot(target: TeamTarget) {
  return {
    role: target.role,
    permissions: effectivePermissions({ ...target, isActive: true }),
    customPermissions: target.customPermissions,
    allBranches: target.allBranches,
    branchIds: target.allBranches ? [] : [...target.branchIds].sort(),
    isActive: target.isActive,
  };
}

async function loadMember(db: Prisma.TransactionClient | typeof prisma, storeId: string, memberId: unknown): Promise<MemberRow> {
  if (typeof memberId !== "string" || !memberId) throw new TeamError("العضو مش موجود", "NOT_FOUND");
  const row = await db.storeMember.findFirst({ where: { id: memberId, storeId }, select: memberSelect });
  if (!row) throw new TeamError("العضو مش موجود", "NOT_FOUND");
  return row;
}

function assertManage(actor: TeamActor, row: MemberRow) {
  const decision = canManageMember(actor, toTarget(row));
  if (!decision.ok) throw new TeamError(decision.reason, "DENIED");
}

function grantOrThrow(actor: TeamActor, request: GrantRequest): CleanGrant {
  const result = checkGrant(actor, request);
  if (!result.ok) throw new TeamError(result.reason, "DENIED");
  return result.grant;
}

/** The branches must be this store's (a forged id from another store is refused). */
async function assertStoreBranches(db: Prisma.TransactionClient | typeof prisma, storeId: string, branchIds: string[]) {
  if (!branchIds.length) return;
  const found = await db.branch.count({ where: { storeId, id: { in: branchIds } } });
  if (found !== branchIds.length) throw new TeamError("فرع مش تبع المتجر ده");
}

/** Placeholder address for a removed store-made account (`.invalid` never resolves, so nothing is ever sent there). */
export function releasedEmail(userId: string): string {
  return `removed.${userId}@released.casho.invalid`;
}

async function revokeSessions(db: Prisma.TransactionClient, userId: string) {
  await db.session.deleteMany({ where: { userId } });
}

// ── Create a staff account (the owner types the email and a password) ───────

export async function createStaffAccount(input: {
  storeId: string;
  actor: TeamActor;
  name: unknown;
  email: unknown;
  password: unknown;
  access: GrantRequest;
}): Promise<{ memberId: string; userId: string }> {
  const name = cleanName(input.name);
  const email = normalizeEmail(input.email);
  const problem = passwordProblem(input.password);
  if (problem) throw new TeamError(problem);
  const grant = grantOrThrow(input.actor, input.access);
  await assertStoreBranches(prisma, input.storeId, grant.branchIds);

  // An email that already has a Casho account is never taken over: that person is invited instead.
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new TeamError("الإيميل ده عليه حساب في كاشو بالفعل. ابعتله دعوة بدل ما تعمل حساب جديد.", "EMAIL_TAKEN");

  const passwordHash = await hashPassword(input.password as string);
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name,
          password: passwordHash,
          passwordAlgo: "argon2id",
          managedByStoreId: input.storeId,
          // The owner typed it; nothing to confirm before the person can work.
          mustVerifyEmail: false,
        },
        select: { id: true },
      });
      const member = await tx.storeMember.create({
        data: {
          userId: user.id,
          storeId: input.storeId,
          role: grant.role,
          permissions: grant.permissions,
          customPermissions: grant.customPermissions,
          allBranches: grant.allBranches,
          addedById: input.actor.userId,
          branches: grant.allBranches ? undefined : { create: grant.branchIds.map((branchId) => ({ branchId })) },
        },
        select: { id: true },
      });
      await recordStoreAudit(
        {
          storeId: input.storeId,
          actorId: input.actor.userId,
          action: "member.created",
          resourceType: "member",
          resourceId: member.id,
          after: { name, email, ...accessSnapshot({ ...grant, userId: user.id, isActive: true }) },
        },
        tx,
      );
      return { memberId: member.id, userId: user.id };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new TeamError("الإيميل ده عليه حساب في كاشو بالفعل. ابعتله دعوة بدل ما تعمل حساب جديد.", "EMAIL_TAKEN");
    }
    throw error;
  }
}

// ── Invite someone who has (or will make) their own account ─────────────────

export async function inviteMember(input: {
  storeId: string;
  actor: TeamActor;
  email: unknown;
  access: GrantRequest;
}): Promise<{ invitationId: string; existingUserId: string | null }> {
  const email = normalizeEmail(input.email);
  const grant = grantOrThrow(input.actor, input.access);
  await assertStoreBranches(prisma, input.storeId, grant.branchIds);

  const [store, user] = await Promise.all([
    prisma.store.findUnique({ where: { id: input.storeId }, select: { userId: true } }),
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
  ]);
  if (user && user.id === store?.userId) throw new TeamError("ده صاحب المتجر نفسه");
  if (user) {
    const member = await prisma.storeMember.findUnique({ where: { userId_storeId: { userId: user.id, storeId: input.storeId } }, select: { id: true } });
    if (member) throw new TeamError("الشخص ده في الفريق بالفعل");
  }

  const invitation = await prisma.$transaction(async (tx) => {
    // One open invitation per email: a new one replaces the old link.
    await tx.storeInvitation.updateMany({
      where: { storeId: input.storeId, email, acceptedAt: null, declinedAt: null },
      data: { declinedAt: new Date() },
    });
    const created = await tx.storeInvitation.create({
      data: {
        email,
        storeId: input.storeId,
        role: grant.role,
        permissions: grant.permissions,
        customPermissions: grant.customPermissions,
        allBranches: grant.allBranches,
        branchIds: grant.branchIds,
        tokenHash: crypto.createHash("sha256").update(crypto.randomBytes(32)).digest("hex"),
        expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
        invitedByUserId: input.actor.userId,
      },
      select: { id: true },
    });
    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actor.userId,
        action: "member.invited",
        resourceType: "invitation",
        resourceId: created.id,
        after: { email, ...accessSnapshot({ ...grant, userId: "", isActive: true }) },
      },
      tx,
    );
    return created;
  });
  return { invitationId: invitation.id, existingUserId: user?.id ?? null };
}

/** Applied when an invitation is accepted: the access it carried, cut to branches that still exist in the store. */
export async function membershipFromInvitation(
  tx: Prisma.TransactionClient,
  invitation: { storeId: string; role: StoreRole; permissions: string[]; customPermissions: boolean; allBranches: boolean; branchIds: string[]; invitedByUserId: string },
  userId: string,
) {
  const branchIds = invitation.allBranches
    ? []
    : (await tx.branch.findMany({ where: { storeId: invitation.storeId, id: { in: invitation.branchIds } }, select: { id: true } })).map((b) => b.id);
  // Every branch it named is gone: fall back to the main branch rather than to all of them.
  if (!invitation.allBranches && branchIds.length === 0) {
    const main = await tx.branch.findFirst({ where: { storeId: invitation.storeId, isDefault: true }, select: { id: true } });
    if (main) branchIds.push(main.id);
  }
  const role = invitation.role === "STORE_OWNER" ? "STORE_STAFF" : invitation.role;
  return tx.storeMember.create({
    data: {
      userId,
      storeId: invitation.storeId,
      role,
      permissions: invitation.permissions,
      customPermissions: invitation.customPermissions,
      allBranches: invitation.allBranches || branchIds.length === 0,
      addedById: invitation.invitedByUserId,
      branches: invitation.allBranches || branchIds.length === 0 ? undefined : { create: branchIds.map((branchId) => ({ branchId })) },
    },
    select: { id: true },
  });
}

// ── Change someone's role, permissions, branches (and a staff account's name) ─

export async function updateMemberAccess(input: {
  storeId: string;
  actor: TeamActor;
  memberId: unknown;
  access: GrantRequest;
  name?: unknown;
}): Promise<void> {
  const grant = grantOrThrow(input.actor, input.access);
  await assertStoreBranches(prisma, input.storeId, grant.branchIds);

  await prisma.$transaction(async (tx) => {
    const row = await loadMember(tx, input.storeId, input.memberId);
    assertManage(input.actor, row);
    const before = toTarget(row);

    const rename = input.name !== undefined && row.user.managedByStoreId === input.storeId ? cleanName(input.name) : null;
    await tx.storeMember.update({
      where: { id: row.id },
      data: {
        role: grant.role,
        permissions: grant.permissions,
        customPermissions: grant.customPermissions,
        allBranches: grant.allBranches,
      },
    });
    await tx.storeMemberBranch.deleteMany({ where: { memberId: row.id } });
    if (!grant.allBranches) {
      await tx.storeMemberBranch.createMany({ data: grant.branchIds.map((branchId) => ({ memberId: row.id, branchId })) });
    }
    if (rename && rename !== row.user.name) {
      await tx.user.update({ where: { id: row.userId }, data: { name: rename } });
    }

    const after = { ...before, ...grant };
    const was = accessSnapshot(before);
    const now = accessSnapshot(after);
    const permissionsChanged = was.role !== now.role || was.permissions.join() !== now.permissions.join();
    const branchesChanged = was.allBranches !== now.allBranches || was.branchIds.join() !== now.branchIds.join();
    if (permissionsChanged || branchesChanged || rename) {
      await recordStoreAudit(
        {
          storeId: input.storeId,
          actorId: input.actor.userId,
          action: permissionsChanged ? "member.permissions_changed" : branchesChanged ? "member.branches_changed" : "member.updated",
          resourceType: "member",
          resourceId: row.id,
          before: { ...was, ...(rename ? { name: row.user.name } : {}) },
          after: { ...now, ...(rename ? { name: rename } : {}) },
        },
        tx,
      );
    }
  });
}

// ── Suspend / bring back ─────────────────────────────────────────────────────

export async function setMemberActive(input: { storeId: string; actor: TeamActor; memberId: unknown; active: boolean }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const row = await loadMember(tx, input.storeId, input.memberId);
    assertManage(input.actor, row);
    if (row.isActive === input.active) return;
    await tx.storeMember.update({
      where: { id: row.id },
      data: { isActive: input.active, deactivatedAt: input.active ? null : new Date() },
    });
    // A staff account has nothing but this store: suspending it signs it out everywhere.
    if (!input.active && row.user.managedByStoreId === input.storeId) await revokeSessions(tx, row.userId);
    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actor.userId,
        action: input.active ? "member.activated" : "member.deactivated",
        resourceType: "member",
        resourceId: row.id,
        before: { isActive: row.isActive },
        after: { isActive: input.active },
      },
      tx,
    );
  });
}

// ── New password for a staff account (the owner only) ──────────────────────

export async function resetStaffPassword(input: { storeId: string; actor: TeamActor; memberId: unknown; password: unknown }): Promise<void> {
  if (!input.actor.isOwner) throw new TeamError("صاحب المتجر بس اللي يغيّر كلمات السر", "DENIED");
  const problem = passwordProblem(input.password);
  if (problem) throw new TeamError(problem);
  const passwordHash = await hashPassword(input.password as string);

  await prisma.$transaction(async (tx) => {
    const row = await loadMember(tx, input.storeId, input.memberId);
    assertManage(input.actor, row);
    // Only accounts this store created: a person's own Casho account keeps its own password.
    if (row.user.managedByStoreId !== input.storeId) {
      throw new TeamError("ده حساب الشخص نفسه، هو اللي يغيّر كلمة السر من «نسيت كلمة السر»", "DENIED");
    }
    await tx.user.update({ where: { id: row.userId }, data: { password: passwordHash, passwordAlgo: "argon2id" } });
    await revokeSessions(tx, row.userId);
    await recordStoreAudit(
      { storeId: input.storeId, actorId: input.actor.userId, action: "member.password_reset", resourceType: "member", resourceId: row.id },
      tx,
    );
  });
}

// ── Remove from the team ─────────────────────────────────────────────────────

export async function removeMember(input: { storeId: string; actor: TeamActor; memberId: unknown }): Promise<{ userId: string }> {
  return prisma.$transaction(async (tx) => {
    const row = await loadMember(tx, input.storeId, input.memberId);
    assertManage(input.actor, row);
    await tx.storeMember.delete({ where: { id: row.id } });
    // The account stays (sales, shifts and logs keep their name); a staff account just can't sign in any more.
    if (row.user.managedByStoreId === input.storeId) {
      await revokeSessions(tx, row.userId);
      // …and gives its email back, so the person can sign up or be added again with it.
      // Not when they still work in another store with it.
      const elsewhere = await tx.storeMember.count({ where: { userId: row.userId } });
      if (elsewhere === 0) {
        await tx.user.update({ where: { id: row.userId }, data: { email: releasedEmail(row.userId), googleId: null } });
      }
    }
    await recordStoreAudit(
      {
        storeId: input.storeId,
        actorId: input.actor.userId,
        action: "member.removed",
        resourceType: "member",
        resourceId: row.id,
        before: { name: row.user.name, email: row.user.email, ...accessSnapshot(toTarget(row)) },
      },
      tx,
    );
    return { userId: row.userId };
  });
}
