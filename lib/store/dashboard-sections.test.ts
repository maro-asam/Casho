import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  canOpenDashboardPath,
  dashboardHome,
  memberNotificationTypes,
  permissionsForPath,
  type DashboardAccess,
} from "./dashboard-sections";
import { ROLE_PRESETS } from "./permissions";

const owner: DashboardAccess = { isOwner: true, permissions: [] };
const manager: DashboardAccess = { isOwner: false, permissions: ROLE_PRESETS.STORE_MANAGER };
const staff: DashboardAccess = { isOwner: false, permissions: ROLE_PRESETS.STORE_STAFF };
const only = (...permissions: string[]): DashboardAccess => ({ isOwner: false, permissions });

describe("which dashboard pages a team member opens", () => {
  it("maps a path to the permissions its section needs", () => {
    expect(permissionsForPath("/dashboard")).toEqual(["dashboard.view"]);
    expect(permissionsForPath("/dashboard/orders/123")).toEqual(["orders.view"]);
    expect(permissionsForPath("/products/new")).toEqual(["products.create"]);
    expect(permissionsForPath("/dashboard/inventory/branches")).toEqual(["branches.view"]);
    expect(permissionsForPath("/dashboard/inventory/branches/billing")).toEqual(["branches.create"]);
    expect(permissionsForPath("/dashboard/inventory/suppliers?x=1")).toEqual(["inventory.receive"]);
    expect(permissionsForPath("/dashboard/settings")).toEqual([]);
    expect(permissionsForPath("/dashboard/balance")).toBeNull();
    expect(permissionsForPath("/dashboard/ordersx")).toBeNull();
  });

  it("the owner opens everything", () => {
    for (const p of ["/dashboard", "/dashboard/settings", "/dashboard/balance/topup", "/dashboard/inventory/branches/billing", "/dashboard/team/activity"]) {
      expect(canOpenDashboardPath(owner, p)).toBe(true);
    }
  });

  it("a manager opens the store's catalog, orders, customers and numbers — not its money, billing or team", () => {
    for (const p of ["/dashboard", "/dashboard/orders", "/dashboard/products/1/edit", "/dashboard/categories", "/dashboard/reviews", "/dashboard/crm/customers", "/dashboard/reports", "/dashboard/inventory", "/dashboard/inventory/branches", "/dashboard/image-compressor", "/dashboard/settings"]) {
      expect(canOpenDashboardPath(manager, p), p).toBe(true);
    }
    for (const p of ["/dashboard/balance", "/dashboard/change-plan", "/dashboard/payment-methods", "/dashboard/shipping", "/dashboard/coupons", "/dashboard/inventory/branches/billing", "/dashboard/team", "/dashboard/team/activity", "/dashboard/integrations/shopify"]) {
      expect(canOpenDashboardPath(manager, p), p).toBe(false);
    }
  });

  it("staff open orders, customers and the POS", () => {
    for (const p of ["/dashboard/orders/1", "/dashboard/crm", "/pos", "/dashboard/notifications", "/dashboard/trial-expired"]) {
      expect(canOpenDashboardPath(staff, p), p).toBe(true);
    }
    for (const p of ["/dashboard", "/dashboard/products", "/dashboard/reports", "/dashboard/inventory", "/dashboard/image-compressor"]) {
      expect(canOpenDashboardPath(staff, p), p).toBe(false);
    }
  });

  it("a custom role opens exactly what it was given", () => {
    const counter = only("inventory.view", "inventory.transfer");
    expect(canOpenDashboardPath(counter, "/dashboard/inventory")).toBe(true);
    expect(canOpenDashboardPath(counter, "/dashboard/inventory/transfers/new")).toBe(true);
    expect(canOpenDashboardPath(counter, "/dashboard/inventory/adjustments")).toBe(false);
    expect(canOpenDashboardPath(counter, "/dashboard/orders")).toBe(false);
  });

  it("owner-only permissions never open a page for a member, whatever was saved", () => {
    const forged = only("branches.create", "store.ownership", "billing.manage", "inventory.approve_transfers");
    expect(canOpenDashboardPath(forged, "/dashboard/inventory/branches/billing")).toBe(false);
    expect(canOpenDashboardPath(forged, "/dashboard/team/activity")).toBe(false);
  });

  it("each member lands on a page they can open", () => {
    expect(dashboardHome(owner)).toBe("/");
    expect(dashboardHome(manager)).toBe("/");
    expect(dashboardHome(staff)).toBe("/orders");
    expect(dashboardHome(only("pos.access"))).toBe("/pos");
    expect(dashboardHome(only())).toBe("/no-access");
  });
});

describe("the store notifications a team member sees", () => {
  it("staff get the orders, a manager the stock and reviews too", () => {
    expect(memberNotificationTypes(staff)).toEqual(["NEW_ORDER", "ORDER_STATUS_CHANGED"]);
    expect(memberNotificationTypes(manager)).toEqual(
      expect.arrayContaining(["NEW_ORDER", "ORDER_STATUS_CHANGED", "LOW_STOCK", "OUT_OF_STOCK", "REVIEW_SUBMITTED", "PURCHASE_ORDER_RECEIVED"]),
    );
  });

  it("never the store's billing, plan or team", () => {
    const seen = new Set([...memberNotificationTypes(staff), ...memberNotificationTypes(manager)]);
    for (const type of ["TOPUP_APPROVED", "SUBSCRIPTION_EXPIRED", "STORE_PAST_DUE", "PLAN_UPGRADED", "MEMBER_JOINED", "SERVICE_REQUEST_UPDATED", "BRANCH_BILLING", "TRANSFER_REQUESTED"] as const) {
      expect(seen.has(type), type).toBe(false);
    }
  });
});

/**
 * A team member opens these sections, so the pages and every action they call
 * must find the store through the dashboard's context (`dashboardStoreWhere`,
 * `mustWorkInStore`…). A lookup by owner (`where: { userId }`) would show a
 * manager nothing — or the store they own themselves — and save into it.
 */
describe("the sections a team member opens never look the store up by its owner", () => {
  const ROOT = path.resolve(import.meta.dirname, "../..");
  const SECTIONS = ["orders", "products", "categories", "reviews", "crm", "reports", "inventory", "notifications", "trial-expired", "team", "coupons", "payment-methods"];
  const OWNER_LOOKUP = /\bwhere:\s*\{\s*userId\s*\}|\bstore:\s*\{\s*userId\s*\}|\bMustOwnStore\(/g;
  const ALLOWED: Record<string, number> = {
    // The /fraud settings form, an owner-only action next to the member ones.
    "actions/store/fraud.actions.ts": 1,
    // Your own stores' notifications, next to the team store's (getNotificationScope).
    "actions/notifications/notifications.actions.ts": 1,
  };

  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      return statSync(full).isDirectory() ? files(full) : /\.tsx?$/.test(name) && !name.endsWith(".test.ts") ? [full] : [];
    });

  const sectionFiles = [
    ...SECTIONS.flatMap((s) => files(path.join(ROOT, "app/(merchant)/dashboard", s))),
    path.join(ROOT, "app/(merchant)/dashboard/page.tsx"),
  ];
  const actionModules = new Set(
    sectionFiles.flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/from "@\/(actions\/[^"]+)"/g)].map((m) => `${m[1]}.ts`),
    ),
  );

  it("finds the actions the sections call", () => {
    expect(actionModules.has("actions/products/products.actions.ts")).toBe(true);
    expect(actionModules.has("actions/crm/customers.actions.ts")).toBe(true);
  });

  it.each([...sectionFiles.map((f) => path.relative(ROOT, f)), ...actionModules])("%s", (rel) => {
    const hits = readFileSync(path.join(ROOT, rel), "utf8").match(OWNER_LOOKUP) ?? [];
    expect(hits.length).toBeLessThanOrEqual(ALLOWED[rel] ?? 0);
  });
});
