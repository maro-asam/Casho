"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Hand, MousePointerClick, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBuilder, type PreviewDevice } from "./BuilderContext";
import BuilderTopBar, { PublishControl } from "./BuilderTopBar";
import BuilderPreviewFrame from "./BuilderPreviewFrame";
import StudioNavigator from "./StudioNavigator";
import { StudioSearch } from "./StudioSearch";
import { STUDIO_TABS, tabOf } from "./studio-tabs";
import { PopupEditorDialog } from "./popups/popup-editor";
import { tdir, tr } from "@/lib/i18n/dashboard";

const DEVICE_KEYS: Record<string, PreviewDevice> = { "1": "mobile", "2": "tablet", "3": "desktop" };

/** ⌘/Ctrl+Z undo · ⌘/Ctrl+⇧Z (or Y) redo · 1/2/3 device · E edit/browse · R reload — ignored while typing. */
function useShortcuts() {
  const { setPreviewDevice, reloadPreview, undo, redo, status, editMode, setEditMode } = useBuilder();
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true], [role=combobox], [role=dialog]")) return;
      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        if (key === "z" && !e.shiftKey && status.canUndo) {
          e.preventDefault();
          void undo();
        } else if (((key === "z" && e.shiftKey) || key === "y") && status.canRedo) {
          e.preventDefault();
          void redo();
        }
        return;
      }
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (DEVICE_KEYS[e.key]) setPreviewDevice(DEVICE_KEYS[e.key]);
      else if (key === "e" || key === "ث") setEditMode(!editMode);
      else if (key === "r" || key === "ق") reloadPreview();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPreviewDevice, reloadPreview, undo, redo, status.canUndo, status.canRedo, editMode, setEditMode]);
}

/** The four places, as a vertical rail (desktop) or a tab bar (phones). */
function StudioTabs({
  orientation,
  onSearch,
  onPick,
}: {
  orientation: "rail" | "bar";
  onSearch?: () => void;
  /** Phones: `true` when the tapped tab was already the current one. */
  onPick?: (sameTab: boolean) => void;
}) {
  const { panel, navigate } = useBuilder();
  const current = tabOf(panel);
  const rail = orientation === "rail";
  return (
    <nav
      aria-label={tr("أجزاء الاستوديو")}
      className={cn(rail ? "flex w-[4.5rem] shrink-0 flex-col items-center gap-1 py-3" : "flex items-stretch justify-around")}
    >
      {rail && onSearch && (
        <button
          type="button"
          onClick={onSearch}
          aria-label={tr("ابحث في الإعدادات")}
          title={tr("ابحث في الإعدادات (Ctrl+K)")}
          className="apple-press mb-2 grid size-11 place-items-center rounded-[14px] bg-card text-foreground/70 shadow-[0_1px_2px_rgba(0,0,0,0.06)] hover:text-foreground"
        >
          <Search className="size-[18px]" />
        </button>
      )}
      {STUDIO_TABS.map((t) => {
        const active = current === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              onPick?.(active);
              // The rail always goes to the tab's own screen; on phones a tap on the open tab only closes it.
              if (!active || !onPick) navigate(t.root);
            }}
            aria-current={active ? "page" : undefined}
            title={t.hint}
            className={cn(
              "apple-press group flex flex-col items-center gap-1 text-[11px] leading-none transition-colors",
              rail ? "w-full py-1.5" : "min-w-0 flex-1 py-1.5",
              active ? "font-semibold text-primary" : "text-foreground/60 hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "grid place-items-center rounded-[12px] transition-colors",
                rail ? "h-9 w-12" : "h-7 w-12",
                active ? "bg-primary/12" : "group-hover:bg-foreground/6",
              )}
            >
              <t.icon className="size-[19px]" strokeWidth={active ? 2.3 : 1.9} />
            </span>
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}

const DESKTOP = "(min-width: 1024px)";
/** One layout at a time — two would mount two canvases fighting over one iframe ref. */
function useIsDesktop() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(DESKTOP);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(DESKTOP).matches,
    () => true,
  );
}

type SheetSize = "closed" | "half" | "full";

/**
 * Phone & small tablets: the store is the screen. The four places sit in a tab
 * bar; a tab (or tapping a section in the store) slides its settings up over
 * the lower part, so the change shows above it as you make it. The handle
 * switches between half and full height.
 */
function CompactStudio({ setSearchOpen }: { setSearchOpen: (v: boolean) => void }) {
  const { panel, section, editMode, setEditMode } = useBuilder();
  const [size, setSize] = useState<SheetSize>("closed");

  // Opening a section from the store (or any navigation) shows its settings.
  const [lastScreen, setLastScreen] = useState(`${panel}:${section ?? ""}`);
  const screen = `${panel}:${section ?? ""}`;
  if (screen !== lastScreen) {
    setLastScreen(screen);
    if (size === "closed") setSize("half");
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-2 px-3 pt-[max(env(safe-area-inset-top),10px)] pb-2">
        <Link
          href="/dashboard"
          aria-label={tr("لوحة التحكم")}
          className="apple-press grid size-9 place-items-center rounded-full text-primary hover:bg-primary/8"
        >
          <ChevronRight className="size-5 ltr:-scale-x-100" strokeWidth={2.2} />
        </Link>
        <div className="flex rounded-full bg-(--sys-gray)/14 p-[3px]" role="radiogroup" aria-label={tr("وضع المعاينة")}>
          {(
            [
              [true, MousePointerClick, tr("تعديل")],
              [false, Hand, tr("تصفّح")],
            ] as const
          ).map(([on, Icon, label]) => (
            <button
              key={String(on)}
              type="button"
              role="radio"
              aria-checked={editMode === on}
              onClick={() => setEditMode(on)}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px]",
                editMode === on ? "bg-card font-semibold shadow-[0_3px_8px_rgba(0,0,0,0.12)]" : "text-foreground/60",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={tr("ابحث في الإعدادات")}
            className="apple-press grid size-9 place-items-center rounded-full text-foreground/70 hover:bg-foreground/6"
          >
            <Search className="size-[18px]" />
          </button>
          <PublishControl className="h-9" />
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <BuilderPreviewFrame fill />

        <AnimatePresence>
          {size !== "closed" && (
            <motion.div
              key="sheet"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
              className={cn(
                "absolute inset-x-0 bottom-0 z-30 flex flex-col overflow-hidden rounded-t-[22px] bg-background shadow-[0_-12px_40px_rgba(0,0,0,0.18)] transition-[height] duration-300 ease-(--ease-apple)",
                size === "full" ? "h-full" : "h-[58%]",
              )}
              dir={tdir()}
            >
              <div className="flex items-center justify-between gap-2 px-3 pt-1.5">
                <span className="size-8" />
                <button
                  type="button"
                  onClick={() => setSize(size === "full" ? "half" : "full")}
                  aria-label={size === "full" ? tr("صغّر الإعدادات") : tr("كبّر الإعدادات")}
                  className="grid h-6 w-16 place-items-center"
                >
                  <span className="h-1.5 w-10 rounded-full bg-foreground/20" />
                </button>
                <button
                  type="button"
                  aria-label={tr("اقفل الإعدادات وشوف المتجر")}
                  onClick={() => setSize("closed")}
                  className="apple-press grid size-8 place-items-center rounded-full bg-(--sys-gray)/14"
                >
                  <X className="size-4" />
                </button>
              </div>
              <StudioNavigator />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="relative z-40 border-t-[0.5px] border-border bg-background/95 px-2 pt-1 pb-[max(env(safe-area-inset-bottom),8px)] backdrop-blur-xl">
        <StudioTabs
          orientation="bar"
          onPick={(alreadyOpen) => setSize(alreadyOpen && size !== "closed" ? "closed" : size === "closed" ? "half" : size)}
        />
      </div>
    </div>
  );
}

export default function BuilderShell() {
  const { editingPopup, storeId, coupons, theme } = useBuilder();
  const desktop = useIsDesktop();
  const [searchOpen, setSearchOpen] = useState(false);
  useShortcuts();

  return (
    <div className="apple-ui relative h-dvh overflow-hidden bg-background text-foreground" dir={tdir()}>
      {desktop ? (
        // ── Desktop: toolbar · settings column · canvas ───────────────────
        <div className="flex h-dvh flex-col">
          <BuilderTopBar />
          <div className="flex min-h-0 flex-1 gap-3 p-3">
            <aside className="flex shrink-0 overflow-hidden rounded-[22px] bg-(--sys-gray)/8 ring-1 ring-black/3">
              <StudioTabs orientation="rail" onSearch={() => setSearchOpen(true)} />
              <div className="flex w-[23rem] flex-col overflow-hidden border-s-[0.5px] border-border bg-(--sys-gray)/4">
                <StudioNavigator />
              </div>
            </aside>
            <BuilderPreviewFrame />
          </div>
        </div>
      ) : (
        <CompactStudio setSearchOpen={setSearchOpen} />
      )}

      <StudioSearch open={searchOpen} onOpenChange={setSearchOpen} />

      {editingPopup && (
        <PopupEditorDialog
          key={editingPopup.id ?? "new"}
          storeId={storeId}
          popup={editingPopup}
          coupons={coupons}
          themeVars={{
            "--store-primary": theme.tokens.primary,
            "--store-primary-foreground": theme.tokens.primaryForeground,
            "--store-background": theme.tokens.background,
            "--store-card": theme.tokens.card,
            "--store-card-foreground": theme.tokens.cardForeground,
            "--store-muted": theme.tokens.muted,
            "--store-muted-foreground": theme.tokens.mutedForeground,
            "--store-border": theme.tokens.border,
            fontFamily: theme.fontFamily,
          }}
        />
      )}
    </div>
  );
}
