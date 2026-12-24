import { FileText, Megaphone, Paintbrush, Sparkles, type LucideIcon } from "lucide-react";
import { tr } from "@/lib/i18n/dashboard";
import type { PanelId } from "./panel-ids";

/**
 * The Studio's four places (the rail): the page you're looking at, its
 * design, what only this theme has, and the selling tools. Every screen
 * belongs to one of them and sits at most one level under it.
 */
export type StudioTab = "page" | "design" | "features" | "sales";

export const STUDIO_TABS: { id: StudioTab; icon: LucideIcon; root: PanelId; readonly label: string; readonly hint: string }[] = [
  { id: "page", icon: FileText, root: "home", get label() { return tr("الصفحة"); }, get hint() { return tr("أقسام الصفحة بالترتيب، والهيدر والفوتر"); } },
  { id: "design", icon: Paintbrush, root: "design", get label() { return tr("التصميم"); }, get hint() { return tr("الثيم والألوان والخط وشكل العرض"); } },
  { id: "features", icon: Sparkles, root: "features", get label() { return tr("المميزات"); }, get hint() { return tr("اللي في الثيم ده بس"); } },
  { id: "sales", icon: Megaphone, root: "sales", get label() { return tr("البيع"); }, get hint() { return tr("النوافذ المنبثقة وواتساب وإشعارات الشراء"); } },
];

const TAB_OF: Record<PanelId, StudioTab> = {
  home: "page",
  sections: "page",
  identity: "page",
  design: "design",
  theme: "design",
  colors: "design",
  fonts: "design",
  layout: "design",
  features: "features",
  sales: "sales",
  popups: "sales",
  whatsapp: "sales",
  "social-proof": "sales",
};

export const tabOf = (panel: PanelId): StudioTab => TAB_OF[panel];

/** Design groups open in place on the design screen; they aren't separate screens. */
export const DESIGN_GROUPS = ["colors", "fonts", "layout"] as const satisfies readonly PanelId[];
export type DesignGroup = (typeof DESIGN_GROUPS)[number];
export const isDesignGroup = (p: PanelId): p is DesignGroup => (DESIGN_GROUPS as readonly string[]).includes(p);

/** A tab's own screen (no back button) vs. a screen one level under it. */
export function isRootScreen(panel: PanelId, section: string | null) {
  if (panel === "home") return true;
  if (panel === "sections") return !section;
  return panel === "design" || isDesignGroup(panel) || panel === "features" || panel === "sales";
}

/** Where «رجوع» goes from a screen under a tab. */
export function parentOf(panel: PanelId): PanelId {
  return STUDIO_TABS.find((t) => t.id === tabOf(panel))!.root;
}
