"use client";

import { useId, useState } from "react";

import type { ProductCardData } from "../../types";
import { ProductGrid } from "../product/ProductCard";
import { Band, SectionHead, Wrap } from "../ui";
import { st } from "@/lib/i18n/storefront";

export type CategoryTab = { name: string; href: string; products: ProductCardData[] };

/** «الأكثر طلبًا في كل قسم»: tabs (home section `showCategoryTabs`, this theme
 *  only): the store's biggest sections as tabs over one grid of their pieces,
 *  switched in place, with "عرض الكل" going to the picked section. Built from
 *  the products the page already loaded (`categoryTabs` in lib/clothes). */
export default function CategoryTabs({ tabs, storeSlug, title }: { tabs: CategoryTab[]; storeSlug: string; title?: string }) {
  const [on, setOn] = useState(0);
  const id = useId();
  if (tabs.length < 2) return null;
  const tab = tabs[Math.min(on, tabs.length - 1)];
  return (
    <Band className="cl-section">
      <Wrap>
        <SectionHead title={title || st("الأكثر طلبًا في كل قسم")} href={tab.href} linkLabel={st("كل {0}", tab.name)} />
        <div role="tablist" aria-label={st("الأقسام")} className="cl-tabs cl-rail">
          {tabs.map((t, i) => (
            <button
              key={t.name}
              type="button"
              role="tab"
              id={`${id}-t${i}`}
              aria-selected={i === on}
              aria-controls={`${id}-p`}
              onClick={() => setOn(i)}
              className="cl-tab"
            >
              {t.name}
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${on}`} key={tab.name} className="cl-tabpanel">
          <ProductGrid products={tab.products} storeSlug={storeSlug} />
        </div>
      </Wrap>
    </Band>
  );
}
