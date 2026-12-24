"use client";

import { useState } from "react";
import { ChevronDown, LayoutGrid, PanelBottom, PanelTop, Plus } from "lucide-react";
import { appleButton } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { useBuilder, type ReadinessItem } from "../BuilderContext";
import { useStudioPages } from "../BuilderTopBar";
import { Group, NavRow, PanelBody } from "../studio-ui";
import { HomeSectionTree } from "./SectionsPanel";
import { lazyIntl, tr } from "@/lib/i18n/dashboard";

const nf = lazyIntl.number();

/** Weighted completion ring. */
function Ring({ value }: { value: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-10 shrink-0" role="img" aria-label={tr("جاهزية المتجر {0}٪", nf.format(value))}>
      <svg viewBox="0 0 40 40" className="size-10 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-foreground/8" />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          className={cn("transition-[stroke-dashoffset] duration-700 ease-(--ease-apple)", value >= 80 ? "text-(--sys-green)" : "text-primary")}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[10px] font-semibold tabular-nums">{tr("{0}٪", nf.format(value))}</span>
    </div>
  );
}

/** "How ready is the store" in one line; opens to the next steps. */
function Readiness() {
  const { readiness, navigate } = useBuilder();
  const [open, setOpen] = useState(false);
  const total = readiness.reduce((s, i) => s + i.weight, 0);
  const done = readiness.filter((i) => i.done).reduce((s, i) => s + i.weight, 0);
  const score = total ? Math.round((done / total) * 100) : 100;
  const next = readiness.filter((i) => !i.done).sort((a, b) => b.weight - a.weight).slice(0, 3);
  if (!next.length) return null;
  const go = (item: ReadinessItem) => (item.panel ? navigate(item.panel) : undefined);

  return (
    <div className="overflow-hidden rounded-[14px] bg-card">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2.5 text-start hover:bg-muted/50">
        <Ring value={score} />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] leading-5 font-medium">{tr("جاهزية متجرك")}</span>
          <span className="block text-[12px] leading-4 text-muted-foreground">
            {next.length === 1 ? tr("فاضل خطوة واحدة تخلّيه أحسن") : tr("فاضل {0} خطوات تخلّيه أحسن", nf.format(next.length))}
          </span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-(--label-3) transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="apple-rows border-t-[0.5px] border-border">
          {next.map((item) => (
            <NavRow key={item.id} label={item.label} description={item.hint} onClick={item.panel ? () => go(item) : undefined} href={item.href} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Which storefront page the canvas shows; the outline below follows it. */
function PagePicker() {
  const { previewPath, setPreviewPath } = useBuilder();
  const pages = useStudioPages();
  return (
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <div role="tablist" aria-label={tr("الصفحة المعروضة")} className="flex w-max gap-1.5">
        {pages.map((p) => (
          <button
            key={p.path}
            type="button"
            role="tab"
            aria-selected={previewPath === p.path}
            onClick={() => setPreviewPath(p.path)}
            className={cn(
              "apple-press h-8 rounded-full px-3.5 text-[13px] transition-colors",
              previewPath === p.path ? "bg-foreground font-semibold text-background" : "bg-card text-foreground/75 hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * «الصفحة»: the page in the canvas as an outline, top to bottom — header,
 * the home sections (drag, hide, add a picture under any) or what shapes the
 * other pages, then the footer. Every row opens its settings.
 */
export default function PagePanel() {
  const { navigate, previewPath } = useBuilder();
  const isHome = previewPath === "/";
  const isProductPage = previewPath.startsWith("/products");

  return (
    <PanelBody>
      <Readiness />
      <PagePicker />

      <section className="space-y-1.5">
        <h3 className="px-4 text-[13px] text-muted-foreground">{tr("الصفحة من فوق لتحت")}</h3>
        <div className="space-y-2">
          <div className="overflow-hidden rounded-[14px] bg-card">
            <NavRow icon={PanelTop} tint="bg-(--sys-gray)" label={tr("الهيدر")} description={tr("اللوجو وشريط الإعلان")} onClick={() => navigate("identity")} />
          </div>

          {isHome ? (
            <HomeSectionTree />
          ) : (
            <div className="overflow-hidden rounded-[14px] bg-card">
              <NavRow
                icon={LayoutGrid}
                tint="bg-(--sys-teal)"
                label={isProductPage ? tr("شكل المنتجات") : tr("شكل الصفحة")}
                description={tr("الصفحة دي بتتبني لوحدها من منتجاتك. شكل الكروت والصور وعدد المنتجات في الصف من «شكل العرض».")}
                onClick={() => navigate("layout")}
              />
            </div>
          )}

          <div className="overflow-hidden rounded-[14px] bg-card">
            <NavRow icon={PanelBottom} tint="bg-(--sys-gray)" label={tr("الفوتر")} description={tr("وصف المتجر")} onClick={() => navigate("identity")} />
          </div>
        </div>
      </section>

      {isHome && (
        <>
          <button type="button" onClick={() => navigate("sections", "library")} className={cn(appleButton.filled, "w-full")}>
            <Plus className="size-4" strokeWidth={2.4} />
            {tr("إضافة قسم أو صورة")}
          </button>
          <p className="-mt-3 px-4 text-center text-[12px] leading-[17px] text-muted-foreground">
            {tr("اسحب عشان ترتّب، أو اضغط على أي حتة في المعاينة عشان تفتح إعداداتها. الأقسام المخفية بتفضل بمحتواها.")}
          </p>
        </>
      )}

      <Group title={tr("صفحات تانية بتأثر على شكل المتجر")}>
        <NavRow label={tr("البانرز")} href="/banners" />
        <NavRow label={tr("التصنيفات")} href="/categories" />
        <NavRow label={tr("الظهور في جوجل")} href="/seo" />
      </Group>
    </PanelBody>
  );
}
