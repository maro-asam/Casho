import {
  BanknoteArrowUp,
  BookOpen,
  Blocks,
  ChartNoAxesCombined,
  CirclePercent,
  CreditCard,
  Gift,
  HandCoins,
  Headset,
  ImageIcon,
  Layers,
  Telescope,
  LayoutDashboard,
  MonitorCheck,
  Package,
  ReceiptText,
  PaintRoller,
  Rocket,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Target,
  TrendingUp,
  Truck,
  Users,
  Warehouse,
  Wallet,
  ShoppingCartIcon,
  type LucideIcon,
} from "lucide-react";
import { tr } from "@/lib/i18n/dashboard";
import { canOpenDashboardPath, type DashboardAccess } from "@/lib/store/dashboard-sections";

export type NavLeaf = {
  name: string;
  href: string;
  icon?: LucideIcon;
  badge?: string;
};

export type NavItem = NavLeaf & {
  icon: LucideIcon;
  /** Sub-pages shown when the item is expanded. */
  children?: NavLeaf[];
  /**
   * Pages that belong to this item but aren't listed in the sidebar (the
   * tools inside Apps — the domain page among them — and the policies page
   * under Settings): they light the item
   * up, show as "item › page" in the topbar and stay in the ⌘K search.
   */
  related?: NavLeaf[];
};

export type NavSection = {
  /** Remembers whether the group is open in the sidebar; omitted (with the title) for the top group. */
  id?: string;
  /** Omitted for the top, most-used group, which is always open. */
  title?: string;
  items: NavItem[];
};

/** Live counts next to an item, keyed by its href (e.g. orders waiting on the merchant). */
export type NavBadges = Partial<Record<string, number>>;

// Single source for the sidebar, the topbar title and the ⌘K search.
// Hrefs are the clean app-subdomain paths; middleware maps them to /dashboard/*.
export const NAV_SECTIONS: NavSection[] = [
  {
    items: [
      { get name() { return tr("نظرة عامة"); }, href: "/", icon: LayoutDashboard },
      { get name() { return tr("الطلبات"); }, href: "/orders", icon: ShoppingCart },
      { get name() { return tr("المنتجات"); }, href: "/products", icon: Package },
      {
        get name() { return tr("العملاء"); },
        href: "/crm",
        icon: Users,
        children: [
          { get name() { return tr("لوحة CRM"); }, href: "/crm" },
          { get name() { return tr("كل العملاء"); }, href: "/crm/customers" },
          { get name() { return tr("الشرائح"); }, href: "/crm/segments" },
          { get name() { return tr("العلامات"); }, href: "/crm/tags" },
          { get name() { return tr("التحليلات"); }, href: "/crm/analytics" },
        ],
      },
      { get name() { return tr("التقارير"); }, href: "/reports", icon: ChartNoAxesCombined },
      { get name() { return tr("الكاشير"); }, href: "/pos", icon: MonitorCheck },
    ],
  },
  {
    id: "store",
    get title() { return tr("المتجر"); },
    items: [
      { get name() { return tr("تخصيص المتجر"); }, href: "/customization", icon: PaintRoller },
      { get name() { return tr("التصنيفات"); }, href: "/categories", icon: Tag },
      { get name() { return tr("البانرات"); }, href: "/banners", icon: ImageIcon },
      { get name() { return tr("المراجعات"); }, href: "/reviews", icon: Star },
      {
        get name() { return tr("التطبيقات"); },
        href: "/apps",
        icon: Blocks,
        // Same list as the cards on /apps (lib/apps/catalog.ts).
        related: [
          { get name() { return tr("الثيمات"); }, href: "/apps/themes" },
          { get name() { return tr("الخطوط"); }, href: "/apps/fonts" },
          { name: "Confirm It", href: "/apps/confirm-it" },
          { get name() { return tr("الدومين الخاص"); }, href: "/domain" },
          { get name() { return tr("ضغط الصور"); }, href: "/image-compressor" },
          { get name() { return tr("QR Code المتجر"); }, href: "/qr-code" },
          { get name() { return tr("انستجرام"); }, href: "/instagram" },
          { get name() { return tr("ربط تيليجرام"); }, href: "/telegram" },
          { get name() { return tr("استيراد من Shopify"); }, href: "/integrations/shopify" },
          { get name() { return tr("استيراد من WooCommerce"); }, href: "/integrations/woocommerce" },
          { get name() { return tr("التكاملات"); }, href: "/integrations" },
          { get name() { return tr("مفاتيح API"); }, href: "/api-keys" },
        ],
      },
    ],
  },
  {
    id: "marketing",
    get title() { return tr("التسويق"); },
    items: [
      { get name() { return tr("أكواد الخصم"); }, href: "/coupons", icon: CirclePercent },
      { get name() { return tr("عروض الشراء مع بعض"); }, href: "/offers", icon: TrendingUp },
      { get name() { return tr("نظام النقاط"); }, href: "/loyalty", icon: Gift },
      { get name() { return tr("عربات التسوق المهجورة"); }, href: "/abandoned-carts", icon: ShoppingCartIcon },
      { get name() { return tr("الظهور في جوجل"); }, href: "/seo", icon: Rocket },
      { get name() { return tr("البيكسل وتتبع الإعلانات"); }, href: "/pixels", icon: Target },
    ],
  },
  {
    id: "operations",
    get title() { return tr("العمليات"); },
    items: [
      {
        get name() { return tr("المخزون"); },
        href: "/inventory",
        icon: Warehouse,
        children: [
          { get name() { return tr("إدارة المخزون"); }, href: "/inventory" },
          { get name() { return tr("حركات المخزون"); }, href: "/inventory/movements" },
          { get name() { return tr("الموردون"); }, href: "/inventory/suppliers" },
          { get name() { return tr("طلبات الشراء"); }, href: "/inventory/purchase-orders" },
          { get name() { return tr("تحويلات الفروع"); }, href: "/inventory/transfers" },
          { get name() { return tr("الفروع"); }, href: "/inventory/branches" },
        ],
      },
      {
        get name() { return tr("الفريق"); },
        href: "/team",
        icon: Users,
        children: [
          { get name() { return tr("الموظفين والصلاحيات"); }, href: "/team" },
          { get name() { return tr("سجل النشاط"); }, href: "/team/activity" },
        ],
      },
      {
        get name() { return tr("الشحن"); },
        href: "/shipping",
        icon: Truck,
        children: [
          { get name() { return tr("الشحنات"); }, href: "/shipping/shipments" },
          { get name() { return tr("شركات الشحن"); }, href: "/shipping/integrations" },
          { get name() { return tr("طرق وأسعار الشحن"); }, href: "/shipping" },
        ],
      },
      { get name() { return tr("المصروفات"); }, href: "/expenses", icon: ReceiptText },
      { get name() { return tr("بوابات الدفع"); }, href: "/payment-methods", icon: CreditCard },
      { get name() { return tr("الحماية من الوهمي"); }, href: "/fraud", icon: ShieldCheck },
    ],
  },
  {
    id: "account",
    get title() { return tr("الحساب"); },
    items: [
      { get name() { return tr("الرصيد"); }, href: "/balance", icon: Wallet },
      { get name() { return tr("الخطة والاشتراك"); }, href: "/change-plan", icon: BanknoteArrowUp },
    ],
  },
  {
    // Pages merchants open now and then: out of the way, a click from anywhere.
    id: "more",
    get title() { return tr("المزيد"); },
    items: [
      { get name() { return tr("المدونة"); }, href: "/blog", icon: BookOpen },
      { get name() { return tr("خدمات إضافية"); }, href: "/services", icon: Layers },
      { get name() { return tr("كاشو شاركس"); }, href: "/sharks", icon: Telescope },
      { get name() { return tr("ادعُ واكسب"); }, href: "/referral", icon: HandCoins },
    ],
  },
];

/** Pinned to the bottom of the sidebar. */
export const NAV_FOOTER: NavItem[] = [
  { get name() { return tr("مركز المساعدة"); }, href: "/support", icon: Headset },
  {
    get name() { return tr("الإعدادات"); },
    href: "/settings",
    icon: Settings,
    related: [{ get name() { return tr("السياسات القانونية"); }, href: "/policies" }],
  },
];

/** `/dashboard/orders/123` and `/orders/123` both become `/orders/123`. */
export function normalizePath(pathname: string) {
  const stripped = pathname.replace(/^\/dashboard(?=\/|$)/, "");
  return stripped === "" ? "/" : stripped;
}

function matches(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export type ActiveNav = { item: NavItem; child?: NavLeaf };

/** The single most specific nav entry for the current path (longest match wins). */
export function findActiveNav(rawPathname: string): ActiveNav | null {
  const pathname = normalizePath(rawPathname);
  let best: (ActiveNav & { length: number }) | null = null;

  for (const item of [...NAV_SECTIONS.flatMap((s) => s.items), ...NAV_FOOTER]) {
    const candidates: ActiveNav[] = [
      ...(item.children ? item.children.map((child) => ({ item, child })) : [{ item }]),
      ...(item.related ?? []).map((child) => ({ item, child })),
    ];

    for (const candidate of candidates) {
      const href = candidate.child?.href ?? candidate.item.href;
      if (matches(pathname, href) && (!best || href.length > best.length)) {
        best = { ...candidate, length: href.length };
      }
    }
  }

  return best ? { item: best.item, child: best.child } : null;
}

/**
 * The nav a store role sees: the owner everything; a team member only the
 * items (and sub-pages) their permissions open (lib/store/dashboard-sections).
 */
export function visibleNav(access: DashboardAccess | null | undefined): { sections: NavSection[]; footer: NavItem[] } {
  if (!access || access.isOwner) return { sections: NAV_SECTIONS, footer: NAV_FOOTER };
  const ok = (href: string) => canOpenDashboardPath(access, href);
  // Spreading reads the translated getters now, at render, in the current locale.
  const keep = (item: NavItem): NavItem[] => {
    const children = item.children?.filter((c) => ok(c.href));
    const related = item.related?.filter((c) => ok(c.href));
    if (ok(item.href)) return [{ ...item, children, related }];
    // The section's own page is closed but some of its pages are open (e.g. transfers without the inventory overview).
    if (children?.length) return [{ ...item, href: children[0].href, children, related }];
    return [];
  };
  const sections = NAV_SECTIONS.map((s) => ({ ...s, items: s.items.flatMap(keep) })).filter((s) => s.items.length > 0);
  return { sections, footer: NAV_FOOTER.flatMap(keep) };
}
