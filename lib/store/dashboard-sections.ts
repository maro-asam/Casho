// ─────────────────────────────────────────────────────────────────────────────
//  Which dashboard pages a store role may open
//
//  The owner opens everything. A team member (lib/store/permissions.ts) opens
//  only the sections their role's permissions cover — a manager: orders,
//  products, categories, reviews, customers, reports and inventory; staff:
//  orders and customers — plus the POS. Settings, payments, shipping, the
//  storefront, marketing, apps, billing and the team stay the owner's.
//  Pure (no server imports): the layout gates paths with it and the sidebar,
//  search and quick actions hide what the role can't open.
// ─────────────────────────────────────────────────────────────────────────────

import type { NotificationType, StoreRole } from "@prisma/client";
import { hasPermission, type StorePermission } from "./permissions";

export type DashboardAccess = { role: StoreRole; isOwner: boolean };

/** Section prefix → the permission it needs. More specific prefixes first. */
const MEMBER_SECTIONS: [prefix: string, permission: StorePermission][] = [
  ["/orders", "view_orders"],
  ["/products", "manage_products"],
  ["/categories", "manage_products"],
  ["/reviews", "manage_products"],
  // The product form links to it for shrinking photos; it touches no store data.
  ["/image-compressor", "manage_products"],
  ["/crm", "manage_customers"],
  ["/reports", "view_analytics"],
  ["/inventory/branches", "manage_branches"],
  ["/inventory", "manage_inventory"],
  ["/pos", "use_pos"],
  // Store notifications (new orders, stock) concern everyone on the team.
  ["/notifications", "view_orders"],
  // Shown when the store's subscription lapsed: explains why everything is closed.
  ["/trial-expired", "view_orders"],
];

/** `/dashboard/orders/1` and `/orders/1` → `/orders/1`; `/dashboard` → `/`. */
export function dashboardPath(pathname: string) {
  const p = pathname.split(/[?#]/)[0].replace(/^\/dashboard(?=\/|$)/, "").replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

/** The permission a dashboard path needs from a team member; null = owner only. */
export function permissionForPath(pathname: string): StorePermission | null {
  const p = dashboardPath(pathname);
  if (p === "/") return "view_analytics";
  const hit = MEMBER_SECTIONS.find(([prefix]) => p === prefix || p.startsWith(`${prefix}/`));
  return hit ? hit[1] : null;
}

export function canOpenDashboardPath(access: DashboardAccess, pathname: string): boolean {
  if (access.isOwner) return true;
  const permission = permissionForPath(pathname);
  return permission !== null && hasPermission(access.role, permission);
}

/**
 * The store notifications a team member sees in the store they work in: only
 * what their sections cover (orders, stock, reviews…) — never billing, plans,
 * the team or apps, which stay the owner's.
 */
const MEMBER_NOTIFICATIONS: [type: NotificationType, permission: StorePermission][] = [
  ["NEW_ORDER", "view_orders"],
  ["ORDER_STATUS_CHANGED", "view_orders"],
  ["LOW_STOCK", "manage_products"],
  ["OUT_OF_STOCK", "manage_products"],
  ["REVIEW_SUBMITTED", "manage_products"],
  ["PURCHASE_ORDER_RECEIVED", "manage_inventory"],
];

export function memberNotificationTypes(role: StoreRole): NotificationType[] {
  return MEMBER_NOTIFICATIONS.filter(([, permission]) => hasPermission(role, permission)).map(([type]) => type);
}

/** Where a team member lands: the overview if they may see the numbers, else the orders. */
export function dashboardHome(access: DashboardAccess): string {
  if (access.isOwner || hasPermission(access.role, "view_analytics")) return "/";
  if (hasPermission(access.role, "view_orders")) return "/orders";
  return "/pos";
}
