"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { useBuilder, type PanelId } from "./BuilderContext";
import { SECTION_META, isSectionKey } from "./section-meta";
import { isBlockSlot } from "@/lib/home-blocks/blocks";
import HomePanel from "./panels/HomePanel";
import DesignPanel from "./panels/DesignPanel";
import SalesPanel from "./panels/SalesPanel";
import ThemePanel from "./panels/ThemePanel";
import FeaturesPanel from "./panels/FeaturesPanel";
import IdentityPanel from "./panels/IdentityPanel";
import SectionsPanel from "./panels/SectionsPanel";
import PopupsPanel from "./panels/PopupsPanel";
import WhatsAppPanel from "./panels/WhatsAppPanel";
import SocialProofPanel from "./panels/SocialProofPanel";
import { cn } from "@/lib/utils";
import { isDesignGroup, isRootScreen, parentOf } from "./studio-tabs";
import { isRtl, tr } from "@/lib/i18n/dashboard";

const PANELS: Record<PanelId, React.ComponentType> = {
  home: HomePanel,
  design: DesignPanel,
  sales: SalesPanel,
  theme: ThemePanel,
  features: FeaturesPanel,
  // Colors, font and layout open in place on the design screen.
  colors: DesignPanel,
  fonts: DesignPanel,
  layout: DesignPanel,
  identity: IdentityPanel,
  sections: SectionsPanel,
  popups: PopupsPanel,
  whatsapp: WhatsAppPanel,
  "social-proof": SocialProofPanel,
};

export const PANEL_TITLES: Record<PanelId, string> = {
  get home() { return tr("الصفحة"); },
  get design() { return tr("التصميم"); },
  get sales() { return tr("أدوات البيع"); },
  get theme() { return tr("اختار ثيم"); },
  get features() { return tr("مميزات الثيم"); },
  get colors() { return tr("التصميم"); },
  get fonts() { return tr("التصميم"); },
  get layout() { return tr("التصميم"); },
  get identity() { return tr("الهيدر والفوتر"); },
  get sections() { return tr("أقسام الرئيسية"); },
  get popups() { return tr("النوافذ المنبثقة"); },
  get whatsapp() { return tr("زر واتساب"); },
  get "social-proof"() { return tr("إشعارات الشراء"); },
};

function screenTitle(panel: PanelId, section: string | null, themeName: string) {
  if (panel === "features") return tr("مميزات {0}", themeName);
  if (panel === "sections" && section === "library") return tr("إضافة قسم أو صورة");
  if (panel === "sections" && isSectionKey(section)) return SECTION_META[section].label;
  if (panel === "sections" && !section) return PANEL_TITLES.home;
  if (panel === "sections" && isBlockSlot(section)) return tr("صورة أو بانر");
  return PANEL_TITLES[panel];
}

/**
 * The Studio's settings column: a navigation stack (home → panel → detail)
 * with iOS-style push/pop transitions and a large title per screen.
 */
/** `bottomInset`: leave room for the floating toolbar on phones. */
export default function StudioNavigator({ bottomInset = false }: { bottomInset?: boolean }) {
  const { panel, section, back, revision, theme } = useBuilder();
  const reduceMotion = useReducedMotion();
  const depth = isRootScreen(panel, section) ? 0 : 1;
  // Push vs. pop decides the slide direction.
  const [nav, setNav] = useState({ depth, forward: true });
  if (nav.depth !== depth) setNav({ depth, forward: depth > nav.depth });
  const forward = nav.depth !== depth ? depth > nav.depth : nav.forward;

  // The section list is the page screen itself.
  const Panel = panel === "sections" && !section ? HomePanel : PANELS[panel];
  const parentTitle = PANEL_TITLES[panel === "sections" ? "home" : parentOf(panel)];
  // Pushed screens come from the trailing edge (the left in RTL).
  const offset = (forward ? 1 : -1) * (isRtl() ? -28 : 28);
  // Design groups share one screen: switching between them doesn't slide.
  const screen = isDesignGroup(panel) ? "design" : panel === "sections" && !section ? "home" : panel;
  const key = `${screen}:${section ?? ""}:${revision}`;

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={key}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: offset }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -offset / 2 }}
          transition={{ type: "spring", stiffness: 420, damping: 38, mass: 0.8 }}
          className={cn("absolute inset-0 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]", bottomInset && "pb-40")}
        >
          <div className="px-4 pt-3 pb-2">
            {depth > 0 ? (
              <button
                type="button"
                onClick={back}
                className="apple-press -ms-2 mb-1 inline-flex h-8 items-center gap-0.5 rounded-full pe-2.5 ps-1 text-[15px] text-primary hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronRight className="size-5 ltr:-scale-x-100" strokeWidth={2.2} />
                {parentTitle}
              </button>
            ) : (
              <div className="h-1" />
            )}
            <h1 className="text-[28px] leading-[34px] font-bold ltr:tracking-[-0.02em]">{screenTitle(panel, section, theme.presetName)}</h1>
          </div>
          <Panel />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
