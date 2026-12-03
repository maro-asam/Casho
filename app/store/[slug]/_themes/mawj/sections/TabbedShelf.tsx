"use client";

import { useMemo, useState } from "react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoryLink, ProductCardData } from "../../types";
import { ProductGrid } from "../product/ProductCard";
import { Band, SectionHead, Wrap, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** A grid with the store's categories as tabs over it: "الكل" first (the
 *  pieces as given, newest first), then each category that has pieces on the
 *  page, in the store's own category order. A tab filters the pieces already
 *  loaded — no request — and "عرض الكل" follows it to that category. With
 *  fewer than two categories it's a plain grid. */
export default function TabbedShelf({
  products,
  categories,
  storeSlug,
  title,
  href,
  max = 8,
}: {
  products: ProductCardData[];
  categories: CategoryLink[];
  storeSlug: string;
  title: string;
  href: string;
  max?: number;
}) {
  const tabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) if (p.categoryName) counts.set(p.categoryName, (counts.get(p.categoryName) ?? 0) + 1);
    return categories.filter((c) => counts.has(c.name)).map((c) => ({ ...c, here: counts.get(c.name) ?? 0 }));
  }, [products, categories]);
  const [tab, setTab] = useState<string | null>(null);
  const active = tabs.find((t) => t.slug === tab) ?? null;
  const list = (active ? products.filter((p) => p.categoryName === active.name) : products).slice(0, max);

  return (
    <Band className="mw-section">
      <Wrap>
        <SectionHead title={title} href={active ? buildStoreUrl(storeSlug, `/categories/${active.slug}`) : href} />
        {tabs.length > 1 && (
          <div role="tablist" aria-label={st("الأقسام")} className="mw-tabs">
            <button type="button" role="tab" aria-selected={!active} onClick={() => setTab(null)} className="mw-tab">
              {st("الكل")}
            </button>
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={active?.slug === t.slug} onClick={() => setTab(t.slug)} className="mw-tab">
                {t.name}
                <span className="mw-tab-count">{num(t.here)}</span>
              </button>
            ))}
          </div>
        )}
        <div role={tabs.length > 1 ? "tabpanel" : undefined}>
          <ProductGrid key={active?.slug ?? "all"} products={list} storeSlug={storeSlug} />
        </div>
      </Wrap>
    </Band>
  );
}
