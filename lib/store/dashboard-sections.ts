// ─────────────────────────────────────────────────────────────────────────────
//  Which dashboard pages a store's team member may open
//
//  The owner opens everything. A team member opens a section when they hold
//  one of the permissions it lists (lib/store/permissions.ts); a few pages
//  (their notifications, settings for their own account) are open to every
//  member. Anything not listed — billing, the storefront, marketing, apps,
//  shipping — stays the owner's.
//  Pure (no server imports): the layout gates paths with it and the sidebar,
//  search and quick actions hide what the member can't open.
// ─────────────────────────────────────────────────────────────────────────────

import type { NotificationType } from "@prisma/client";
import { can, canAny, type PermissionHolder, type StorePermission } from "./permissions";

export type DashboardAccess = PermissionHolder;

/** Open to every active member. */
const ANY_MEMBER: readonly StorePermission[] = [];

/** Section prefix → the permissions that open it (any one). More specific prefixes first. */
const MEMBER_SECTIONS: [prefix: string, permissions: readonly StorePermission[]][] = [
  ["/orders", ["orders.view"]],
  ["/products/new", ["products.create"]],
  ["/products/import", ["products.create"]],
  ["/products", ["products.view"]],
  ["/categories", ["products.view"]],
  ["/reviews", ["reviews.view"]],
  // The product form links to it for shrinking photos; it touches no store data.
  ["/image-compressor", ["products.images"]],
  ["/crm", ["customers.view"]],
  ["/reports", ["dashboard.sales", "dashboard.analytics", "finance.revenue"]],
  // Paying for branches is the owner's.
  ["/inventory/branches/billing", ["branches.create"]],
  ["/inventory/branches", ["branches.view"]],
  ["/inventory/transfers/new", ["inventory.transfer"]],
  ["/inventory/transfers", ["inventory.transfer", "inventory.receive"]],
  ["/inventory/movements", ["inventory.history"]],
  ["/inventory/suppliers", ["inventory.receive"]],
  ["/inventory/purchase-orders", ["inventory.receive"]],
  ["/inventory/adjustments", ["inventory.update"]],
  ["/inventory", ["inventory.view"]],
  ["/pos", ["pos.access"]],
  // The store's activity log is the owner's.
  ["/team/activity", ["store.ownership"]],
  ["/team/new", ["team.create"]],
  ["/team", ["team.view"]],
  ["/coupons/new", ["discounts.create"]],
  ["/coupons", ["discounts.view"]],
  ["/payment-methods", ["finance.payment_methods"]],
  ["/expenses", ["finance.expenses"]],
  // Their own account (language, sessions) is there; the store's settings need settings.view.
  ["/settings", ANY_MEMBER],
  // Store notifications, filtered to what the member's permissions cover.
  ["/notifications", ANY_MEMBER],
  // Shown when the store's subscription lapsed: explains why everything is closed.
  ["/trial-expired", ANY_MEMBER],
  // Where a member with no page left lands.
  ["/no-access", ANY_MEMBER],
];

/** `/dashboard/orders/1` and `/orders/1` → `/orders/1`; `/dashboard` → `/`. */
export function dashboardPath(pathname: string) {
  const p = pathname.split(/[?#]/)[0].replace(/^\/dashboard(?=\/|$)/, "").replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

/** The permissions a dashboard path needs from a team member (any one; [] = every member); null = owner only. */
export function permissionsForPath(pathname: string): readonly StorePermission[] | null {
  const p = dashboardPath(pathname);
  if (p === "/") return ["dashboard.view"];
  const hit = MEMBER_SECTIONS.find(([prefix]) => p === prefix || p.startsWith(`${prefix}/`));
  return hit ? hit[1] : null;
}

export function canOpenDashboardPath(access: DashboardAccess, pathname: string): boolean {
  if (access.isOwner) return true;
  const permissions = permissionsForPath(pathname);
  if (permissions === null) return false;
  return permissions.length === 0 || canAny(access, permissions);
}

/**
 * The store notifications a team member sees in the store they work in: only
 * what their permissions cover (orders, stock, reviews…) — never billing,
 * plans, the team or apps, which stay the owner's.
 */
const MEMBER_NOTIFICATIONS: [type: NotificationType, permissions: readonly StorePermission[]][] = [
  ["NEW_ORDER", ["orders.view"]],
  ["ORDER_STATUS_CHANGED", ["orders.view"]],
  ["LOW_STOCK", ["products.view", "inventory.view"]],
  ["OUT_OF_STOCK", ["products.view", "inventory.view"]],
  ["REVIEW_SUBMITTED", ["reviews.view"]],
  ["PURCHASE_ORDER_RECEIVED", ["inventory.receive"]],
  ["SHIFT_OPENED", ["branches.reports"]],
  ["SHIFT_CLOSED", ["branches.reports"]],
];

export function memberNotificationTypes(access: DashboardAccess): NotificationType[] {
  return MEMBER_NOTIFICATIONS.filter(([, permissions]) => canAny(access, permissions)).map(([type]) => type);
}

/** Where a team member lands: the first section their permissions open. */
export function dashboardHome(access: DashboardAccess): string {
  if (access.isOwner || can(access, "dashboard.view")) return "/";
  const order: [string, StorePermission][] = [
    ["/orders", "orders.view"],
    ["/pos", "pos.access"],
    ["/products", "products.view"],
    ["/inventory", "inventory.view"],
    ["/crm", "customers.view"],
    ["/team", "team.view"],
    ["/reports", "dashboard.sales"],
  ];
  return order.find(([, p]) => can(access, p))?.[0] ?? "/no-access";
}
