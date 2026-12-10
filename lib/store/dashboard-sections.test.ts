import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  canOpenDashboardPath,
  dashboardHome,
  memberNotificationTypes,
  permissionForPath,
  type DashboardAccess,
} from "./dashboard-sections";

const owner: DashboardAccess = { role: "STORE_OWNER", isOwner: true };
const manager: DashboardAccess = { role: "STORE_MANAGER", isOwner: false };
const staff: DashboardAccess = { role: "STORE_STAFF", isOwner: false };

describe("which dashboard pages a store role opens", () => {
  it("maps a path to the permission its section needs", () => {
    expect(permissionForPath("/dashboard")).toBe("view_analytics");
    expect(permissionForPath("/dashboard/orders/123")).toBe("view_orders");
    expect(permissionForPath("/products/new")).toBe("manage_products");
    expect(permissionForPath("/dashboard/inventory/branches")).toBe("manage_branches");
    expect(permissionForPath("/dashboard/inventory/suppliers?x=1")).toBe("manage_inventory");
    expect(permissionForPath("/dashboard/settings")).toBeNull();
    expect(permissionForPath("/dashboard/ordersx")).toBeNull();
  });

  it("the owner opens everything", () => {
    for (const p of ["/dashboard", "/dashboard/settings", "/dashboard/balance/topup", "/dashboard/inventory/branches"]) {
      expect(canOpenDashboardPath(owner, p)).toBe(true);
    }
  });

  it("a manager opens the store's catalog, orders, customers and numbers — not its settings or money", () => {
    for (const p of ["/dashboard", "/dashboard/orders", "/dashboard/products/1/edit", "/dashboard/categories", "/dashboard/reviews", "/dashboard/crm/customers", "/dashboard/reports", "/dashboard/inventory", "/dashboard/image-compressor"]) {
      expect(canOpenDashboardPath(manager, p), p).toBe(true);
    }
    for (const p of ["/dashboard/settings", "/dashboard/balance", "/dashboard/change-plan", "/dashboard/payment-methods", "/dashboard/shipping", "/dashboard/coupons", "/dashboard/inventory/branches", "/dashboard/integrations/shopify"]) {
      expect(canOpenDashboardPath(manager, p), p).toBe(false);
    }
  });

  it("staff open orders and customers only", () => {
    for (const p of ["/dashboard/orders/1", "/dashboard/crm", "/dashboard/notifications", "/dashboard/trial-expired"]) {
      expect(canOpenDashboardPath(staff, p), p).toBe(true);
    }
    for (const p of ["/dashboard", "/dashboard/products", "/dashboard/reports", "/dashboard/inventory", "/dashboard/image-compressor"]) {
      expect(canOpenDashboardPath(staff, p), p).toBe(false);
    }
  });

  it("each role lands on a page it can open", () => {
    expect(dashboardHome(owner)).toBe("/");
    expect(dashboardHome(manager)).toBe("/");
    expect(dashboardHome(staff)).toBe("/orders");
  });
});

describe("the store notifications a team member sees", () => {
  it("staff get the orders, a manager the stock and reviews too", () => {
    expect(memberNotificationTypes("STORE_STAFF")).toEqual(["NEW_ORDER", "ORDER_STATUS_CHANGED"]);
    expect(memberNotificationTypes("STORE_MANAGER")).toEqual(
      expect.arrayContaining(["NEW_ORDER", "ORDER_STATUS_CHANGED", "LOW_STOCK", "OUT_OF_STOCK", "REVIEW_SUBMITTED", "PURCHASE_ORDER_RECEIVED"]),
    );
  });

  it("never the store's billing, plan or team", () => {
    const seen = new Set([...memberNotificationTypes("STORE_STAFF"), ...memberNotificationTypes("STORE_MANAGER")]);
    for (const type of ["TOPUP_APPROVED", "SUBSCRIPTION_EXPIRED", "STORE_PAST_DUE", "PLAN_UPGRADED", "MEMBER_JOINED", "SERVICE_REQUEST_UPDATED"] as const) {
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
  const SECTIONS = ["orders", "products", "categories", "reviews", "crm", "reports", "inventory", "notifications", "trial-expired"];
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
