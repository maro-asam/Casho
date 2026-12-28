"use client";

import Link from "next/link";
import { Ellipsis, LayoutDashboard, MonitorCheck, Package, ShoppingCart, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n/dashboard";
import { canOpenDashboardPath } from "@/lib/store/dashboard-sections";
import { useDashboardAccess } from "./dashboard-access";
import type { ActiveNav, NavBadges } from "./dashboard-nav";

type Tab = { href: string; icon: LucideIcon; label: () => string };

// The four places a merchant opens all day; everything else is under «المزيد».
const TABS: Tab[] = [
  { href: "/", icon: LayoutDashboard, label: () => tr("الرئيسية") },
  { href: "/orders", icon: ShoppingCart, label: () => tr("الطلبات") },
  { href: "/products", icon: Package, label: () => tr("المنتجات") },
  { href: "/pos", icon: MonitorCheck, label: () => tr("الكاشير") },
];

const countLabel = (count: number) => (count > 99 ? "99+" : String(count));

/** Phones only: a tab bar at the bottom of every dashboard page. «المزيد» opens the full menu. */
export default function MobileTabBar({
  active,
  badges,
  onMore,
  moreOpen,
}: {
  active: ActiveNav | null;
  badges?: NavBadges;
  onMore: () => void;
  moreOpen: boolean;
}) {
  const access = useDashboardAccess();
  const tabs = TABS.filter((tab) => !access || canOpenDashboardPath(access, tab.href));
  const onTab = (href: string) => active?.item.href === href;
  const moreActive = moreOpen || (active !== null && !tabs.some((tab) => onTab(tab.href)));

  const cell =
    "apple-press relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl";

  return (
    <nav
      aria-label={tr("التنقل السريع")}
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      {/* Denser than the top bar's glass: the labels sit over busy lists and photos. */}
      <div
        className="apple-glass flex h-16 items-stretch rounded-[22px] px-1"
        style={{ background: "color-mix(in oklab, var(--card) 90%, transparent)" }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const current = onTab(tab.href);
          const count = badges?.[tab.href] ?? 0;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={current ? "page" : undefined}
              className={cn(cell, current ? "font-semibold text-primary" : "text-muted-foreground")}
            >
              <span className="relative">
                <Icon className="size-[22px]" strokeWidth={current ? 2.1 : 1.8} />
                {count > 0 && (
                  <span className="absolute -top-1.5 -end-2.5 min-w-4 rounded-full bg-(--sys-red) px-1 text-center text-[10px] leading-4 font-semibold text-white tabular-nums">
                    {countLabel(count)}
                  </span>
                )}
              </span>
              <span className="truncate">{tab.label()}</span>
              {count > 0 && <span className="sr-only">{tr("{0} مستني", countLabel(count))}</span>}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          className={cn(cell, moreActive ? "font-semibold text-primary" : "text-muted-foreground")}
        >
          <Ellipsis className="size-[22px]" strokeWidth={moreActive ? 2.1 : 1.8} />
          <span className="truncate">{tr("المزيد")}</span>
        </button>
      </div>
    </nav>
  );
}
