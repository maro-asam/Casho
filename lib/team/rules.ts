/**
 * Who may manage whom on a store's team, and what they may hand out. Pure, so
 * the anti-escalation rules are unit-tested on their own (rules.test.ts) and
 * enforced the same way by every team action (lib/team/service.ts).
 *
 * The owner manages everyone and can grant any member permission (never the
 * owner-only ones: approving transfers, opening paid branches, billing,
 * ownership). A team member with team.* permissions manages only people who
 * have no more than they do: no permission and no branch the actor lacks, and
 * never themselves or the owner. What they grant is cut to the same bounds.
 */
import type { StoreRole } from "@prisma/client";
import {
  can,
  cleanPermissions,
  effectivePermissions,
  isMemberRole,
  matchesPreset,
  type MemberPermission,
  type PermissionHolder,
} from "@/lib/store/permissions";

export type TeamActor = PermissionHolder & {
  userId: string;
  /** null = every branch (the owner, or a member of all branches). */
  branchIds: string[] | null;
};

export type TeamTarget = {
  userId: string;
  role: StoreRole;
  permissions: string[];
  customPermissions: boolean;
  isActive: boolean;
  allBranches: boolean;
  branchIds: string[];
};

export type TeamDecision = { ok: true } | { ok: false; reason: string };

const deny = (reason: string): TeamDecision => ({ ok: false, reason });
const allow: TeamDecision = { ok: true };

/** The member's permissions as their role/customization gives them (active or not: we compare what they could do). */
export function targetPermissions(target: TeamTarget): MemberPermission[] {
  return effectivePermissions({ ...target, isActive: true });
}

/** a ⊆ b for branch scopes (null = all branches). */
export function branchScopeWithin(inner: string[] | null, outer: string[] | null): boolean {
  if (outer === null) return true;
  if (inner === null) return false;
  const allowed = new Set(outer);
  return inner.every((id) => allowed.has(id));
}

/**
 * May `actor` act on `target` at all (edit, deactivate, remove…)? The action's
 * own permission (team.edit, team.deactivate…) is checked by the caller.
 */
export function canManageMember(actor: TeamActor, target: TeamTarget): TeamDecision {
  if (target.role === "STORE_OWNER") return deny("مينفعش تعدّل صاحب المتجر");
  if (actor.isOwner) return allow;
  if (actor.userId === target.userId) return deny("مينفعش تعدّل صلاحياتك أو حسابك بنفسك");
  const mine = new Set(actor.permissions);
  if (!targetPermissions(target).every((p) => mine.has(p))) {
    return deny("العضو ده عنده صلاحيات مش عندك، فصاحب المتجر بس اللي يعدّله");
  }
  if (!branchScopeWithin(target.allBranches ? null : target.branchIds, actor.branchIds)) {
    return deny("العضو ده شغال في فروع مش معاك، فصاحب المتجر بس اللي يعدّله");
  }
  return allow;
}

export type GrantRequest = {
  role: StoreRole;
  /** Used for STORE_CUSTOM, or when `customPermissions` is on. */
  permissions?: readonly unknown[];
  customPermissions?: boolean;
  allBranches: boolean;
  branchIds: readonly unknown[];
};

export type CleanGrant = {
  role: StoreRole;
  permissions: MemberPermission[];
  customPermissions: boolean;
  allBranches: boolean;
  branchIds: string[];
};

/**
 * Cleans what is asked for and checks the actor may grant it. Unknown and
 * owner-only keys are dropped; anything the actor lacks is refused (never
 * silently trimmed, so the page shows what really got saved).
 */
export function checkGrant(actor: TeamActor, request: GrantRequest): { ok: true; grant: CleanGrant } | { ok: false; reason: string } {
  if (!isMemberRole(request.role)) return { ok: false, reason: "اختار دور: مدير فرع أو موظف أو دور مخصص" };

  const picked = cleanPermissions(request.permissions ?? []);
  // A manager/staff whose picks equal the role's preset follows the preset (and its future changes).
  const custom =
    request.role === "STORE_CUSTOM" || (Boolean(request.customPermissions) && !matchesPreset(request.role, picked));
  const permissions = custom ? picked : [];
  const granted = effectivePermissions({ role: request.role, permissions, customPermissions: custom, isActive: true });
  if (custom && permissions.length === 0) return { ok: false, reason: "اختار صلاحية واحدة على الأقل" };

  if (!actor.isOwner) {
    const missing = granted.filter((p) => !can(actor, p));
    if (missing.length) return { ok: false, reason: "مينفعش تدّي صلاحيات مش عندك" };
  }

  const branchIds = [...new Set(request.branchIds.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 64))];
  if (!request.allBranches && branchIds.length === 0) return { ok: false, reason: "اختار فرع واحد على الأقل" };
  if (!actor.isOwner && !branchScopeWithin(request.allBranches ? null : branchIds, actor.branchIds)) {
    return { ok: false, reason: "مينفعش تدّي فروع مش شغال فيها" };
  }

  return {
    ok: true,
    grant: {
      role: request.role,
      permissions: custom ? permissions : [],
      customPermissions: custom,
      allBranches: request.allBranches,
      branchIds: request.allBranches ? [] : branchIds,
    },
  };
}

/** A password the owner sets for a staff account (same rules as signup). */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== "string") return "اكتب كلمة سر";
  if (password.length < 8) return "كلمة السر لازم تكون ٨ حروف على الأقل";
  if (password.length > 100) return "كلمة السر طويلة جدًا";
  if (!/\d/.test(password)) return "كلمة السر لازم يكون فيها رقم واحد على الأقل";
  return null;
}
