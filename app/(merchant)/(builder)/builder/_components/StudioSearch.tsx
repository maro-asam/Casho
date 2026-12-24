"use client";

import { useEffect } from "react";
import { FileSearch, Search, type LucideIcon } from "lucide-react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { useBuilder, type PanelId } from "./BuilderContext";
import { useStudioPages } from "./BuilderTopBar";
import { SECTION_META, allSectionKeys } from "./section-meta";
import { STUDIO_TABS } from "./studio-tabs";
import { themeSwitches } from "./theme-features";

type Hit = { id: string; label: string; hint?: string; icon?: LucideIcon; keywords: string[]; go: () => void };

/** Settings people look for by what they want, not by where it lives. */
function settingHits(nav: (p: PanelId, s?: string | null) => void): Hit[] {
  const s = (id: string, label: string, panel: PanelId, keywords: string[], hint?: string): Hit => ({ id, label, hint, keywords, go: () => nav(panel) });
  return [
    s("logo", tr("اللوجو"), "identity", [tr("لوجو"), "logo", tr("شعار"), tr("الهيدر")]),
    s("announcement", tr("شريط الإعلان"), "identity", [tr("إعلان"), tr("الشريط اللي فوق"), "announcement", tr("الهيدر")]),
    s("cover", tr("صورة الغلاف"), "identity", [tr("غلاف"), "cover"]),
    s("description", tr("وصف المتجر"), "identity", [tr("الفوتر"), tr("وصف"), "footer"]),
    s("theme", tr("غيّر الثيم"), "theme", [tr("ثيم"), tr("قالب"), "theme", "template"]),
    s("colors", tr("ألوان المتجر"), "colors", [tr("لون"), tr("لون الزرار"), tr("ألوان"), "color", "palette"]),
    s("dark", tr("الوضع الغامق والفاتح"), "colors", [tr("غامق"), tr("فاتح"), "dark", "light", tr("دارك")]),
    s("fonts", tr("الخط"), "fonts", [tr("خط"), "font", tr("فونت")]),
    s("language", tr("لغة المتجر"), "fonts", [tr("لغة"), tr("إنجليزي"), tr("عربي"), "language", "english"]),
    s("hero", tr("شكل البانر الرئيسي"), "layout", [tr("بانر"), tr("سلايدر"), "hero", "banner", "slider"]),
    s("navbar", tr("شكل القائمة العلوية"), "layout", [tr("قائمة"), tr("منيو"), "navbar", "menu"]),
    s("card", tr("شكل كارت المنتج"), "layout", [tr("كارت"), tr("منتج"), "card"]),
    s("ratio", tr("مقاس صور المنتجات"), "layout", [tr("صورة"), tr("مقاس"), tr("طولي"), "image", "ratio"]),
    s("cols", tr("عدد المنتجات في الصف"), "layout", [tr("أعمدة"), tr("صف"), "columns", "grid"]),
    s("buttons", tr("شكل الزراير"), "layout", [tr("زرار"), tr("زراير"), "buttons", tr("دوران")]),
    s("categories", tr("شكل التصنيفات"), "layout", [tr("تصنيفات"), tr("أقسام"), "categories"]),
    s("motion", tr("الحركة والمسافات"), "layout", [tr("حركة"), tr("أنيميشن"), tr("مسافات"), "motion", "animation"]),
    s("popups", tr("النوافذ المنبثقة"), "popups", [tr("بوب اب"), tr("خصم"), tr("كوبون"), "popup"]),
    s("whatsapp", tr("زر واتساب"), "whatsapp", [tr("واتساب"), tr("واتس"), "whatsapp"]),
    s("social-proof", tr("إشعارات الشراء"), "social-proof", [tr("اشترى"), tr("إشعارات"), "social proof"]),
  ];
}

export function StudioSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { navigate, theme, setPreviewPath } = useBuilder();
  const pages = useStudioPages();

  // ⌘K / Ctrl+K anywhere in the Studio.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  const close = (run: () => void) => () => {
    onOpenChange(false);
    run();
  };

  const settings = settingHits(navigate);
  const switches = themeSwitches(theme.presetId).map((sw) => ({ id: `sw-${sw.key}`, label: sw.label, icon: sw.icon, go: () => navigate("features") }));
  const sections = allSectionKeys(theme.presetId).map((k) => ({ id: k, label: SECTION_META[k].label, icon: SECTION_META[k].icon, go: () => navigate("sections", k) }));

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={tr("ابحث في الإعدادات")} description={tr("اكتب اللي عايز تغيّره")}>
      <Command dir={tdir()} className="apple-ui">
        <CommandInput placeholder={tr("عايز تغيّر إيه؟ مثلاً: لون الزرار، اللوجو، واتساب…")} />
        <CommandList className="max-h-[60vh]">
          <CommandEmpty>{tr("مفيش إعداد بالاسم ده. جرّب كلمة تانية.")}</CommandEmpty>
          <CommandGroup heading={tr("الإعدادات")}>
            {[...settings, ...switches].map((h) => (
              <CommandItem key={h.id} value={`${h.id} ${h.label}`} keywords={"keywords" in h ? (h.keywords as string[]) : undefined} onSelect={close(h.go)}>
                {h.icon ? <h.icon className="size-4" /> : <Search className="size-4 opacity-50" />}
                {h.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={tr("أقسام الصفحة الرئيسية")}>
            {sections.map((h) => (
              <CommandItem key={h.id} value={`${h.id} ${h.label}`} onSelect={close(h.go)}>
                <h.icon className="size-4" />
                {h.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={tr("اعرض صفحة")}>
            {pages.map((p) => (
              <CommandItem
                key={p.path}
                value={`page ${p.path} ${p.label}`}
                onSelect={close(() => {
                  setPreviewPath(p.path);
                  navigate("home");
                })}
              >
                <FileSearch className="size-4" />
                {p.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={tr("روح على")}>
            {STUDIO_TABS.map((t) => (
              <CommandItem key={t.id} value={`tab ${t.id} ${t.label} ${t.hint}`} onSelect={close(() => navigate(t.root))}>
                <t.icon className="size-4" />
                {t.label}
                <span className="ms-auto truncate text-[12px] text-muted-foreground">{t.hint}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
