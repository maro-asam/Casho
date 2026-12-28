// ─────────────────────────────────────────────────────────────────────────────
//  What a store's team member may do
//
//  The owner may do everything. A member's permissions are a set of keys from
//  PERMISSION_GROUPS: the role's preset (ROLE_PRESETS) until the owner picks
//  them by hand (StoreMember.customPermissions), then exactly the picked ones.
//  Members from before per-member permissions keep their role's preset, which
//  matches what the role could do then.
//
//  Every key here is enforced on the server (pages, actions, API routes): the
//  sidebar only mirrors it. OWNER_ONLY lists what no member can ever be given.
//  Pure (no server imports): the dashboard's client components read it too.
// ─────────────────────────────────────────────────────────────────────────────

import type { StoreRole } from "@prisma/client";
import { tr } from "@/lib/i18n/dashboard";

export const PERMISSION_KEYS = [
  // Dashboard
  "dashboard.view",
  "dashboard.sales",
  "dashboard.analytics",
  // POS
  "pos.access",
  "pos.sell",
  "pos.discount",
  "pos.history",
  "pos.refund",
  "pos.register",
  // Orders
  "orders.view",
  "orders.edit",
  "orders.status",
  "orders.cancel",
  // Products
  "products.view",
  "products.create",
  "products.edit",
  "products.delete",
  "products.prices",
  "products.variants",
  "products.images",
  // Inventory
  "inventory.view",
  "inventory.update",
  "inventory.receive",
  "inventory.transfer",
  "inventory.history",
  // Customers
  "customers.view",
  "customers.create",
  "customers.edit",
  "customers.delete",
  "customers.history",
  // Team
  "team.view",
  "team.create",
  "team.edit",
  "team.permissions",
  "team.deactivate",
  // Branches
  "branches.view",
  "branches.edit",
  "branches.reports",
  // Finance
  "finance.revenue",
  "finance.profit",
  "finance.expenses",
  "finance.reports",
  "finance.payment_methods",
  // Discounts
  "discounts.view",
  "discounts.create",
  "discounts.edit",
  "discounts.delete",
  // Reviews
  "reviews.view",
  "reviews.approve",
  "reviews.reject",
  // Settings
  "settings.view",
  "settings.edit",
] as const;

/** A permission a member can be given. */
export type MemberPermission = (typeof PERMISSION_KEYS)[number];

/** What only the store owner can do — shown locked in the permission picker, never stored on a member. */
export const OWNER_ONLY_KEYS = [
  "inventory.approve_transfers",
  "branches.create",
  "billing.manage",
  "store.ownership",
] as const;
export type OwnerOnlyPermission = (typeof OWNER_ONLY_KEYS)[number];

export type StorePermission = MemberPermission | OwnerOnlyPermission;

const MEMBER_KEYS = new Set<string>(PERMISSION_KEYS);

export function isMemberPermission(value: unknown): value is MemberPermission {
  return typeof value === "string" && MEMBER_KEYS.has(value);
}

/** Keeps known member permissions only, once each, in catalog order. */
export function cleanPermissions(values: readonly unknown[]): MemberPermission[] {
  const picked = new Set(values.filter(isMemberPermission));
  return PERMISSION_KEYS.filter((k) => picked.has(k));
}

// ── The catalog the permission picker shows ──────────────────────────────────

export type PermissionItem = { key: StorePermission; label: string; hint?: string; ownerOnly?: boolean };
export type PermissionGroup = { id: string; label: string; items: PermissionItem[] };

/** Labels are getters (translated when read): never copy them at module level. */
export function permissionGroups(): PermissionGroup[] {
  return [
    {
      id: "dashboard",
      label: tr("لوحة التحكم"),
      items: [
        { key: "dashboard.view", label: tr("عرض لوحة التحكم"), hint: tr("صفحة النظرة العامة") },
        { key: "dashboard.sales", label: tr("إحصائيات المبيعات"), hint: tr("أرقام المبيعات والطلبات، وتقارير المبيعات والمنتجات والكاشير") },
        { key: "dashboard.analytics", label: tr("التحليلات"), hint: tr("تقارير العملاء والمخزون وأكواد الخصم") },
      ],
    },
    {
      id: "pos",
      label: tr("الكاشير (POS)"),
      items: [
        { key: "pos.access", label: tr("فتح الكاشير"), hint: tr("شاشة البيع والبحث عن المنتجات") },
        { key: "pos.sell", label: tr("إنشاء مبيعات"), hint: tr("إتمام البيع وتعليق الفواتير") },
        { key: "pos.discount", label: tr("عمل خصومات"), hint: tr("خصم على الفاتورة وقت البيع") },
        { key: "pos.history", label: tr("سجل المبيعات"), hint: tr("فواتيره وورديّاته اللي فاتت") },
        { key: "pos.refund", label: tr("المرتجعات واسترداد الفلوس"), hint: tr("إلغاء بيعة بيتم كمرتجع كامل") },
        { key: "pos.register", label: tr("فتح وقفل الدرج"), hint: tr("الورديات وإيداع وسحب النقدية") },
      ],
    },
    {
      id: "orders",
      label: tr("الطلبات"),
      items: [
        { key: "orders.view", label: tr("عرض الطلبات") },
        { key: "orders.edit", label: tr("تعديل الطلبات"), hint: tr("الشحنات والتحصيل وحظر الأرقام الوهمية") },
        { key: "orders.status", label: tr("تغيير حالة الطلب") },
        { key: "orders.cancel", label: tr("إلغاء الطلبات") },
      ],
    },
    {
      id: "products",
      label: tr("المنتجات"),
      items: [
        { key: "products.view", label: tr("عرض المنتجات") },
        { key: "products.create", label: tr("إضافة منتجات"), hint: tr("ويشمل الاستيراد من ملف") },
        { key: "products.edit", label: tr("تعديل المنتجات"), hint: tr("ويشمل التصنيفات") },
        { key: "products.delete", label: tr("حذف المنتجات") },
        { key: "products.prices", label: tr("تعديل الأسعار"), hint: tr("السعر وسعر الخصم والتكلفة") },
        { key: "products.variants", label: tr("المقاسات والألوان والمتغيرات") },
        { key: "products.images", label: tr("صور المنتجات") },
      ],
    },
    {
      id: "inventory",
      label: tr("المخزون"),
      items: [
        { key: "inventory.view", label: tr("عرض المخزون") },
        { key: "inventory.update", label: tr("تعديل الكميات"), hint: tr("الجرد والتسويات") },
        { key: "inventory.receive", label: tr("استلام بضاعة"), hint: tr("الموردين وطلبات الشراء واستلام التحويلات") },
        { key: "inventory.transfer", label: tr("طلب تحويل بين الفروع") },
        { key: "inventory.approve_transfers", label: tr("الموافقة على التحويلات ورفضها"), ownerOnly: true },
        { key: "inventory.history", label: tr("سجل حركات المخزون") },
      ],
    },
    {
      id: "customers",
      label: tr("العملاء"),
      items: [
        { key: "customers.view", label: tr("عرض العملاء") },
        { key: "customers.create", label: tr("إضافة عملاء") },
        { key: "customers.edit", label: tr("تعديل بيانات العملاء"), hint: tr("الملاحظات والعلامات والشرائح والمحفظة") },
        { key: "customers.delete", label: tr("حذف العملاء") },
        { key: "customers.history", label: tr("سجل مشتريات العميل") },
      ],
    },
    {
      id: "team",
      label: tr("الفريق"),
      items: [
        { key: "team.view", label: tr("عرض الموظفين") },
        { key: "team.create", label: tr("إضافة موظفين") },
        { key: "team.edit", label: tr("تعديل بيانات الموظفين"), hint: tr("الفروع وكلمة السر") },
        { key: "team.permissions", label: tr("إدارة صلاحيات الموظفين"), hint: tr("في حدود صلاحياته هو بس") },
        { key: "team.deactivate", label: tr("إيقاف الموظفين وإزالتهم") },
      ],
    },
    {
      id: "branches",
      label: tr("الفروع"),
      items: [
        { key: "branches.view", label: tr("عرض الفروع") },
        { key: "branches.edit", label: tr("تعديل بيانات فروعه"), hint: tr("الاسم والعنوان والتليفون") },
        { key: "branches.reports", label: tr("تقارير الفروع"), hint: tr("ورديات ومبيعات كل الكاشيرية في فروعه") },
        { key: "branches.create", label: tr("إضافة فروع (مدفوعة)"), ownerOnly: true },
      ],
    },
    {
      id: "finance",
      label: tr("الإدارة المالية"),
      items: [
        { key: "finance.revenue", label: tr("عرض الإيرادات"), hint: tr("صافي المبيعات ومتوسط الطلب") },
        { key: "finance.profit", label: tr("تقارير الأرباح"), hint: tr("التكلفة والربح في التقارير") },
        { key: "finance.expenses", label: tr("المصروفات"), hint: tr("تسجيل مصروفات فروعه وتعديلها ومسحها") },
        { key: "finance.reports", label: tr("تصدير التقارير المالية"), hint: tr("Excel للطلبات والتقارير") },
        { key: "finance.payment_methods", label: tr("إدارة طرق الدفع") },
        { key: "billing.manage", label: tr("الرصيد والاشتراك والفواتير"), ownerOnly: true },
      ],
    },
    {
      id: "discounts",
      label: tr("الخصومات والكوبونات"),
      items: [
        { key: "discounts.view", label: tr("عرض أكواد الخصم") },
        { key: "discounts.create", label: tr("إنشاء أكواد خصم") },
        { key: "discounts.edit", label: tr("تعديل أكواد الخصم") },
        { key: "discounts.delete", label: tr("حذف أكواد الخصم") },
      ],
    },
    {
      id: "reviews",
      label: tr("التقييمات"),
      items: [
        { key: "reviews.view", label: tr("عرض التقييمات") },
        { key: "reviews.approve", label: tr("نشر التقييمات"), hint: tr("الموافقة على تقييمات العملاء وإضافة تقييمات") },
        { key: "reviews.reject", label: tr("رفض وإخفاء التقييمات"), hint: tr("ويشمل الحذف") },
      ],
    },
    {
      id: "settings",
      label: tr("الإعدادات"),
      items: [
        { key: "settings.view", label: tr("عرض إعدادات المتجر") },
        { key: "settings.edit", label: tr("تعديل إعدادات المتجر"), hint: tr("البيانات والعملة واللغة وإيقاف المتجر مؤقتًا") },
        { key: "store.ownership", label: tr("نقل ملكية المتجر وحذفه"), ownerOnly: true },
      ],
    },
  ];
}

// ── Role presets ─────────────────────────────────────────────────────────────

const MANAGER_PRESET: MemberPermission[] = [
  "dashboard.view",
  "dashboard.sales",
  "dashboard.analytics",
  "pos.access",
  "pos.sell",
  "pos.discount",
  "pos.history",
  "pos.refund",
  "pos.register",
  "orders.view",
  "orders.edit",
  "orders.status",
  "orders.cancel",
  "products.view",
  "products.create",
  "products.edit",
  "products.delete",
  "products.prices",
  "products.variants",
  "products.images",
  "inventory.view",
  "inventory.update",
  "inventory.receive",
  "inventory.transfer",
  "inventory.history",
  "customers.view",
  "customers.create",
  "customers.edit",
  "customers.delete",
  "customers.history",
  "branches.view",
  "branches.reports",
  "finance.revenue",
  "finance.profit",
  "finance.reports",
  "reviews.view",
  "reviews.approve",
  "reviews.reject",
];

const STAFF_PRESET: MemberPermission[] = [
  "pos.access",
  "pos.sell",
  "pos.discount",
  "pos.history",
  "pos.refund",
  "pos.register",
  "orders.view",
  "orders.status",
  "orders.cancel",
  "customers.view",
  "customers.create",
  "customers.edit",
  "customers.delete",
  "customers.history",
];

/**
 * What a role can do until the owner picks permissions by hand. MANAGER and
 * STAFF match what the roles could do before per-member permissions (minus
 * approving transfers, now the owner's). CUSTOM has no preset.
 */
export const ROLE_PRESETS: Record<Exclude<StoreRole, "STORE_OWNER">, readonly MemberPermission[]> = {
  STORE_MANAGER: MANAGER_PRESET,
  STORE_STAFF: STAFF_PRESET,
  STORE_CUSTOM: [],
};

export type MemberAccessInput = {
  role: StoreRole;
  permissions: readonly string[];
  customPermissions: boolean;
  isActive?: boolean;
};

/** The permissions a member actually has. Inactive members have none. */
export function effectivePermissions(member: MemberAccessInput): MemberPermission[] {
  if (member.isActive === false) return [];
  if (member.role === "STORE_OWNER") return [...PERMISSION_KEYS];
  if (member.customPermissions || member.role === "STORE_CUSTOM") return cleanPermissions(member.permissions);
  return [...ROLE_PRESETS[member.role]];
}

/** Whether a picked set is exactly the role's preset (then it's saved as "follows the preset"). */
export function matchesPreset(role: StoreRole, permissions: readonly string[]) {
  if (role === "STORE_OWNER" || role === "STORE_CUSTOM") return false;
  const preset = ROLE_PRESETS[role];
  const picked = cleanPermissions(permissions);
  return picked.length === preset.length && preset.every((p) => picked.includes(p));
}

// ── Checks ───────────────────────────────────────────────────────────────────

/** Anyone acting in a store: the owner, or a member with a permission set. */
export type PermissionHolder = { isOwner: boolean; permissions: readonly string[] };

export function can(holder: PermissionHolder | null | undefined, permission: StorePermission): boolean {
  if (!holder) return false;
  if (holder.isOwner) return true;
  if (!isMemberPermission(permission)) return false;
  return holder.permissions.includes(permission);
}

export function canAny(holder: PermissionHolder | null | undefined, permissions: readonly StorePermission[]) {
  return permissions.some((p) => can(holder, p));
}

// ── Labels ───────────────────────────────────────────────────────────────────

export const ROLE_LABELS: Record<StoreRole, string> = {
  get STORE_OWNER() { return tr("مالك المتجر"); },
  get STORE_MANAGER() { return tr("مدير فرع"); },
  get STORE_STAFF() { return tr("موظف"); },
  get STORE_CUSTOM() { return tr("دور مخصص"); },
};

export const ROLE_COLORS: Record<StoreRole, string> = {
  STORE_OWNER: "bg-amber-500/15 text-amber-700 border-amber-200",
  STORE_MANAGER: "bg-blue-500/15 text-blue-700 border-blue-200",
  STORE_STAFF: "bg-slate-500/15 text-slate-700 border-slate-200",
  STORE_CUSTOM: "bg-violet-500/15 text-violet-700 border-violet-200",
};

/** Roles a member can be given (the owner is never a member). */
export const MEMBER_ROLES = ["STORE_MANAGER", "STORE_STAFF", "STORE_CUSTOM"] as const satisfies readonly StoreRole[];
export type MemberRole = (typeof MEMBER_ROLES)[number];

export function isMemberRole(value: unknown): value is MemberRole {
  return typeof value === "string" && (MEMBER_ROLES as readonly string[]).includes(value);
}
