"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, PanelRightClose, PanelRightOpen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { displayHost } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import { visibleNav, type ActiveNav, type NavBadges, type NavItem, type NavSection } from "./dashboard-nav";
import { useDashboardAccess } from "./dashboard-access";
import { isRtl, tr } from "@/lib/i18n/dashboard";

type Props = {
  store: { name: string; slug: string; url: string };
  active: ActiveNav | null;
  /** Live counts (orders waiting…), keyed by item href. */
  badges?: NavBadges;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** Called after following a link (closes the mobile sheet). */
  onNavigate?: () => void;
  /** Off for the landing page's inert demo, where these routes don't exist. */
  prefetch?: boolean;
};

function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

/** Which titled groups the merchant opened or closed, remembered in this browser. */
const SECTIONS_KEY = "casho-sidebar-sections-v2";

/** Groups that start folded: pages merchants open now and then. */
const FOLDED_BY_DEFAULT = new Set(["more"]);

function readSectionsRaw() {
  try {
    return localStorage.getItem(SECTIONS_KEY) ?? "";
  } catch {
    return "";
  }
}

function parseSectionPrefs(raw: string): Record<string, boolean> {
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function sectionHasActive(section: NavSection, active: ActiveNav | null) {
  return Boolean(active && section.items.some((item) => item.href === active.item.href));
}

const countLabel = (count: number) => (count > 99 ? "99+" : String(count));

// macOS sidebar rows: monochrome glyphs, tinted glyph + soft fill on the current page.
const itemBase =
  "apple-press flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";
const itemIdle = "text-sidebar-foreground/80 hover:bg-sidebar-accent";
const itemActive = "bg-sidebar-accent font-semibold text-sidebar-foreground";

export default function DashboardSidebar({ store, active, badges, collapsed = false, onToggleCollapsed, onNavigate, prefetch }: Props) {
  const nav = visibleNav(useDashboardAccess());
  // Groups start open when they contain the current page; the user can toggle freely after.
  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () => new Set(active?.child ? [active.item.href] : []),
  );

  // Every group starts open (except «المزيد», unless its page is open); the
  // merchant can fold any group and the sidebar remembers it.
  const sectionsRaw = useSyncExternalStore(subscribeStorage, readSectionsRaw, () => "");
  const sectionPrefs = useMemo(() => parseSectionPrefs(sectionsRaw), [sectionsRaw]);
  const sectionOpen = (section: NavSection) =>
    !section.id || collapsed || (sectionPrefs[section.id] ?? (!FOLDED_BY_DEFAULT.has(section.id) || sectionHasActive(section, active)));
  const toggleSection = (section: NavSection) => {
    if (!section.id) return;
    const next = { ...parseSectionPrefs(readSectionsRaw()), [section.id]: !sectionOpen(section) };
    try {
      localStorage.setItem(SECTIONS_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked — nothing to remember.
    }
    window.dispatchEvent(new Event("storage"));
  };

  const toggleGroup = (href: string) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(href)) next.delete(href);
      else next.add(href);
      return next;
    });

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = active?.item.href === item.href;
    const count = badges?.[item.href] ?? 0;

    // Collapsed rail: icon only, groups jump to their first page.
    if (collapsed) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>
            <Link
              href={item.href}
              onClick={onNavigate}
              prefetch={prefetch}
              aria-label={count > 0 ? `${item.name} (${count})` : item.name}
              aria-current={isActive ? "page" : undefined}
              className={cn(itemBase, "relative justify-center px-0", isActive ? itemActive : itemIdle)}
            >
              <Icon className={cn("size-[18px] shrink-0", isActive && "text-sidebar-primary")} strokeWidth={1.8} />
              {count > 0 && <span aria-hidden className="absolute top-1.5 end-3 size-2 rounded-full bg-(--sys-red) ring-2 ring-sidebar" />}
            </Link>
          </TooltipTrigger>
          <TooltipContent side={isRtl() ? "left" : "right"}>{count > 0 ? `${item.name} · ${countLabel(count)}` : item.name}</TooltipContent>
        </Tooltip>
      );
    }

    if (item.children) {
      const open = openGroups.has(item.href);
      const panelId = `nav-group-${item.href.replace(/\W/g, "")}`;

      return (
        <div key={item.href}>
          <button
            type="button"
            onClick={() => toggleGroup(item.href)}
            aria-expanded={open}
            aria-controls={panelId}
            className={cn(itemBase, "w-full", isActive && !open ? itemActive : itemIdle)}
          >
            <Icon className={cn("size-[18px] shrink-0", isActive && "text-sidebar-primary")} strokeWidth={1.8} />
            <span className="flex-1 truncate text-start">{item.name}</span>
            <ChevronDown
              className={cn("size-3.5 text-(--label-3) transition-transform duration-300 ease-(--ease-apple)", open && "rotate-180")}
            />
          </button>

          {open && (
            <ul id={panelId} className="my-0.5 space-y-0.5 ps-7">
              {item.children.map((child) => {
                const childActive = active?.child?.href === child.href;
                return (
                  <li key={child.href}>
                    <Link
                      href={child.href}
                      onClick={onNavigate}
                      prefetch={prefetch}
                      aria-current={childActive ? "page" : undefined}
                      className={cn(itemBase, "h-8 text-[13px]", childActive ? cn(itemActive, "text-sidebar-primary") : itemIdle)}
                    >
                      <span className="truncate">{child.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        prefetch={prefetch}
        aria-current={isActive ? "page" : undefined}
        className={cn(itemBase, isActive ? itemActive : itemIdle)}
      >
        <Icon className={cn("size-[18px] shrink-0", isActive && "text-sidebar-primary")} strokeWidth={1.8} />
        <span className="flex-1 truncate">{item.name}</span>
        {count > 0 && (
          <span
            aria-label={tr("{0} مستني", countLabel(count))}
            className="min-w-5 rounded-full bg-(--sys-red) px-1.5 py-px text-center text-[11px] font-semibold text-white tabular-nums"
          >
            {countLabel(count)}
          </span>
        )}
        {!count && item.badge && (
          <span className="rounded-full bg-sidebar-accent px-1.5 py-px text-[10px] font-semibold text-sidebar-foreground/70">
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="apple-glass flex h-full flex-col overflow-hidden rounded-[22px] text-sidebar-foreground">
      {/* Store */}
      <div className={cn("flex h-16 shrink-0 items-center gap-2.5", collapsed ? "justify-center px-2" : "px-3.5")}>
        <div className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-linear-to-b from-sidebar-primary/85 to-sidebar-primary text-xs font-bold text-sidebar-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,.3)]">
          {initialsOf(store.name)}
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight">{store.name}</p>
            <p className="truncate text-[11px] font-normal text-muted-foreground" dir="ltr">
              {displayHost(store.url)}
            </p>
          </div>
        )}
        {onToggleCollapsed && !collapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapsed}
            aria-label={tr("طي القائمة")}
            className="size-8 shrink-0 rounded-full text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            <PanelRightClose className="size-4 ltr:-scale-x-100" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label={tr("القائمة الرئيسية")}
        className="scrollbar-hide flex-1 overflow-y-auto px-2 pt-1 pb-3 mask-[linear-gradient(to_bottom,transparent,black_12px,black_calc(100%-16px),transparent)]"
      >
        {onToggleCollapsed && collapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapsed}
            aria-label={tr("توسيع القائمة")}
            className="mb-2 h-9 w-full rounded-[10px] text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            <PanelRightOpen className="size-4 ltr:-scale-x-100" />
          </Button>
        )}

        <div className={cn(collapsed ? "space-y-2" : "space-y-4")}>
          {nav.sections.map((section, i) => {
            const open = sectionOpen(section);
            const panelId = `nav-section-${section.id ?? i}`;
            const count = section.items.reduce((sum, item) => sum + (badges?.[item.href] ?? 0), 0);
            return (
              <div key={section.id ?? i}>
                {section.title &&
                  (collapsed ? (
                    <div className="mx-3 mb-2 border-t-[0.5px] border-sidebar-border" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSection(section)}
                      aria-expanded={open}
                      aria-controls={panelId}
                      className="group/section apple-press mb-0.5 flex h-6 w-full items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                    >
                      <span className="flex-1 text-start">{section.title}</span>
                      {!open && count > 0 && <span aria-hidden className="size-1.5 rounded-full bg-(--sys-red)" />}
                      {/* Like a macOS sidebar: the fold arrow shows on hover, or while the group is folded. */}
                      <ChevronDown
                        className={cn(
                          "size-3.5 transition-[transform,opacity] duration-300 ease-(--ease-apple)",
                          open ? "opacity-0 group-hover/section:opacity-100 group-focus-visible/section:opacity-100" : "rtl:rotate-90 ltr:-rotate-90",
                        )}
                      />
                    </button>
                  ))}
                {open && (
                  <div id={panelId} className="space-y-0.5">
                    {section.items.map(renderItem)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="mx-2 shrink-0 space-y-0.5 border-t-[0.5px] border-sidebar-border py-2">{nav.footer.map(renderItem)}</div>
    </div>
  );
}
