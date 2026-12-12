import { describe, expect, it } from "vitest";
import { ROLE_PRESETS } from "@/lib/store/permissions";
import { branchScopeWithin, canManageMember, checkGrant, passwordProblem, type TeamActor, type TeamTarget } from "./rules";

const owner: TeamActor = { userId: "owner", isOwner: true, permissions: [], branchIds: null };
const supervisor: TeamActor = {
  userId: "sup",
  isOwner: false,
  permissions: ["team.view", "team.create", "team.permissions", "orders.view", "pos.access"],
  branchIds: ["b1"],
};
const target = (over: Partial<TeamTarget> = {}): TeamTarget => ({
  userId: "t",
  role: "STORE_CUSTOM",
  permissions: ["orders.view"],
  customPermissions: true,
  isActive: true,
  allBranches: false,
  branchIds: ["b1"],
  ...over,
});

describe("branch scopes", () => {
  it("null means every branch", () => {
    expect(branchScopeWithin(["a"], null)).toBe(true);
    expect(branchScopeWithin(null, null)).toBe(true);
    expect(branchScopeWithin(null, ["a"])).toBe(false);
    expect(branchScopeWithin(["a", "b"], ["a"])).toBe(false);
    expect(branchScopeWithin(["a"], ["a", "b"])).toBe(true);
  });
});

describe("who may manage whom", () => {
  it("nobody edits the owner, the owner edits everyone else", () => {
    expect(canManageMember(owner, target({ role: "STORE_OWNER" })).ok).toBe(false);
    expect(canManageMember(owner, target({ permissions: ["finance.profit"] })).ok).toBe(true);
  });

  it("a member never edits themselves", () => {
    expect(canManageMember(supervisor, target({ userId: "sup" })).ok).toBe(false);
  });

  it("a member edits only people with no more permissions or branches than they have", () => {
    expect(canManageMember(supervisor, target()).ok).toBe(true);
    expect(canManageMember(supervisor, target({ permissions: ["orders.view", "finance.profit"] })).ok).toBe(false);
    expect(canManageMember(supervisor, target({ branchIds: ["b2"] })).ok).toBe(false);
    expect(canManageMember(supervisor, target({ allBranches: true, branchIds: [] })).ok).toBe(false);
    // A preset role counts with its preset's permissions.
    expect(canManageMember(supervisor, target({ role: "STORE_MANAGER", customPermissions: false, permissions: [] })).ok).toBe(false);
  });
});

describe("what may be granted", () => {
  it("owner-only and unknown keys are dropped, even by the owner", () => {
    const res = checkGrant(owner, {
      role: "STORE_CUSTOM",
      permissions: ["orders.view", "inventory.approve_transfers", "branches.create", "billing.manage", "store.ownership", "made.up"],
      allBranches: true,
      branchIds: [],
    });
    expect(res).toEqual({ ok: true, grant: { role: "STORE_CUSTOM", permissions: ["orders.view"], customPermissions: true, allBranches: true, branchIds: [] } });
  });

  it("the owner role can't be granted, nor an unknown one", () => {
    expect(checkGrant(owner, { role: "STORE_OWNER", permissions: [], allBranches: true, branchIds: [] }).ok).toBe(false);
    expect(checkGrant(owner, { role: "ADMIN" as never, permissions: [], allBranches: true, branchIds: [] }).ok).toBe(false);
  });

  it("a custom role needs at least one permission, a limited one at least one branch", () => {
    expect(checkGrant(owner, { role: "STORE_CUSTOM", permissions: [], allBranches: true, branchIds: [] }).ok).toBe(false);
    expect(checkGrant(owner, { role: "STORE_STAFF", allBranches: false, branchIds: [] }).ok).toBe(false);
  });

  it("a preset role whose picks match the preset follows the preset", () => {
    const res = checkGrant(owner, { role: "STORE_STAFF", permissions: [...ROLE_PRESETS.STORE_STAFF], customPermissions: true, allBranches: true, branchIds: [] });
    expect(res).toMatchObject({ ok: true, grant: { customPermissions: false, permissions: [] } });
  });

  it("a member can't grant what they lack — refused, not trimmed", () => {
    expect(checkGrant(supervisor, { role: "STORE_CUSTOM", permissions: ["orders.view", "finance.revenue"], allBranches: false, branchIds: ["b1"] }).ok).toBe(false);
    expect(checkGrant(supervisor, { role: "STORE_STAFF", allBranches: false, branchIds: ["b1"] }).ok).toBe(false);
    expect(checkGrant(supervisor, { role: "STORE_CUSTOM", permissions: ["orders.view"], allBranches: false, branchIds: ["b2"] }).ok).toBe(false);
    expect(checkGrant(supervisor, { role: "STORE_CUSTOM", permissions: ["orders.view"], allBranches: true, branchIds: [] }).ok).toBe(false);
    expect(checkGrant(supervisor, { role: "STORE_CUSTOM", permissions: ["orders.view"], allBranches: false, branchIds: ["b1", "b1", 7] }))
      .toEqual({ ok: true, grant: { role: "STORE_CUSTOM", permissions: ["orders.view"], customPermissions: true, allBranches: false, branchIds: ["b1"] } });
  });
});

describe("staff passwords", () => {
  it("8+ characters with a digit, at most 100", () => {
    expect(passwordProblem("short1")).not.toBeNull();
    expect(passwordProblem("longenough")).not.toBeNull();
    expect(passwordProblem("a".repeat(101) + "1")).not.toBeNull();
    expect(passwordProblem(123456789)).not.toBeNull();
    expect(passwordProblem("secret123")).toBeNull();
  });
});
