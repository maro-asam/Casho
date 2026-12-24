"use client";

import { useRef, useState } from "react";
import { ChevronDown, Droplets, LayoutGrid, Type, type LucideIcon } from "lucide-react";
import { STORE_THEMES, type StoreThemeId } from "@/constants/store-themes";
import { cn } from "@/lib/utils";
import { useBuilder } from "../BuilderContext";
import { IconTile, PanelBody } from "../studio-ui";
import { THEME_PREVIEWS } from "../theme-previews";
import { isDesignGroup, type DesignGroup } from "../studio-tabs";
import ColorsPanel from "./ColorsPanel";
import FontsPanel from "./FontsPanel";
import LayoutPanel from "./LayoutPanel";
import { StylePicker } from "./StylePicker";
import { tr } from "@/lib/i18n/dashboard";

const GROUPS: { id: DesignGroup; icon: LucideIcon; tint: string; readonly label: string; readonly hint: string; Body: React.ComponentType }[] = [
  { id: "colors", icon: Droplets, tint: "bg-primary", get label() { return tr("الألوان والمظهر"); }, get hint() { return tr("ألوان علامتك، فاتح وغامق"); }, Body: ColorsPanel },
  { id: "fonts", icon: Type, tint: "bg-(--sys-orange)", get label() { return tr("الخط واللغة"); }, get hint() { return tr("خط المتجر ولغته"); }, Body: FontsPanel },
  { id: "layout", icon: LayoutGrid, tint: "bg-(--sys-teal)", get label() { return tr("شكل العرض"); }, get hint() { return tr("البانر والكروت والأقسام والزراير"); }, Body: LayoutPanel },
];

/**
 * «التصميم»: the theme on top, then colors, font and layout on the same
 * screen as sections that open in place — one at a time, no screens to dig
 * through. `navigate("colors")` (and fonts / layout) lands here with it open.
 */
export default function DesignPanel() {
  const { panel, theme, navigate } = useBuilder();
  const [open, setOpen] = useState<DesignGroup | null>(isDesignGroup(panel) ? panel : null);
  // Arriving from elsewhere (a readiness step, search) opens that group.
  const [arrivedAt, setArrivedAt] = useState(panel);
  if (panel !== arrivedAt) {
    setArrivedAt(panel);
    if (isDesignGroup(panel)) setOpen(panel);
  }
  const refs = useRef<Partial<Record<DesignGroup, HTMLElement | null>>>({});
  const id = theme.presetId as StoreThemeId;
  const Preview = THEME_PREVIEWS[id];

  function toggle(g: DesignGroup) {
    const next = open === g ? null : g;
    setOpen(next);
    if (next) requestAnimationFrame(() => refs.current[next]?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }

  return (
    <PanelBody className="space-y-3">
      <button
        type="button"
        onClick={() => navigate("theme")}
        className="apple-press flex w-full items-center gap-3 overflow-hidden rounded-[18px] bg-card p-2.5 text-start ring-1 ring-transparent transition-shadow hover:ring-foreground/10 focus-visible:outline-none focus-visible:ring-primary/50"
      >
        <div className="pointer-events-none w-28 shrink-0 overflow-hidden rounded-[10px] [&>div]:rounded-[10px] [&>div]:border-0">{Preview && <Preview />}</div>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] text-muted-foreground">{tr("الثيم")}</span>
          <span className="block truncate text-[16px] leading-6 font-semibold">{STORE_THEMES[id]?.name ?? theme.presetName}</span>
          <span className="mt-1 inline-flex h-7 items-center rounded-full bg-primary/10 px-3 text-[12px] font-medium text-primary">{tr("غيّر الثيم")}</span>
        </span>
      </button>

      <div className="py-2">
        <StylePicker />
      </div>

      {GROUPS.map((g) => {
        const isOpen = open === g.id;
        return (
          <section
            key={g.id}
            ref={(el) => {
              refs.current[g.id] = el;
            }}
            className={cn("scroll-mt-2 overflow-hidden rounded-[18px] transition-colors", isOpen ? "bg-(--sys-gray)/6 ring-1 ring-foreground/6" : "bg-card")}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggle(g.id)}
              className={cn("flex w-full items-center gap-3 px-4 py-3 text-start", isOpen ? "bg-card" : "hover:bg-muted/50")}
            >
              <IconTile icon={g.icon} tint={g.tint} />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-5 font-medium">{g.label}</span>
                <span className="block truncate text-[12px] leading-4 text-muted-foreground">
                  {g.id === "fonts" ? theme.fontName : g.hint}
                </span>
              </span>
              <ChevronDown className={cn("size-4 shrink-0 text-(--label-3) transition-transform duration-200", isOpen && "rotate-180")} />
            </button>
            {isOpen && (
              <div className="px-3 pt-3 [&>.apple-form]:px-0 [&>.apple-form]:pt-0 [&>.apple-form]:pb-3">
                <g.Body />
              </div>
            )}
          </section>
        );
      })}
    </PanelBody>
  );
}
