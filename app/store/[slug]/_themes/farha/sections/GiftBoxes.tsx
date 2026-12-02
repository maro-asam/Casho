import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoryCardStyle } from "@/types/store-theme.types";
import type { CategoryLink } from "../../types";
import { Band, Bow, CategoryArt, Ribbon, SectionHead, Wrap, delay, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** The store's categories as gifts on a counter. Studio "category shape":
 *  square — each category a wrapped box: its photo under a crossed ribbon and a bow, the name on a tag (theme default)
 *  circle — round tins with a ribbon round the rim and the name under them
 *  pill   — one row of ribbon-ended name pills */
export default function GiftBoxes({ categories, storeSlug, style, title = st("تسوّق حسب القسم") }: { categories: CategoryLink[]; storeSlug: string; style: CategoryCardStyle; title?: string }) {
  const list = categories.filter((c) => c.productCount > 0).slice(0, 12);
  if (list.length === 0) return null;
  const url = (c: CategoryLink) => buildStoreUrl(storeSlug, `/categories/${c.slug}`);

  if (style === "pill") {
    return (
      <Band className="fr-section fr-section--tight">
        <Wrap>
          <nav aria-label={st("الأقسام")}>
            <ul className="fr-pills">
              {list.map((c, i) => (
                <li key={c.id} className="fr-reveal" style={delay(Math.min(i, 6))}>
                  <Link href={url(c)} className="fr-pill">
                    {c.name}
                    <span className="fr-num text-(--fr-ink-3)">{num(c.productCount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Wrap>
      </Band>
    );
  }

  return (
    <Band className="fr-section">
      <Wrap>
        <SectionHead kicker={st("لكل حد هدية")} title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
      </Wrap>
      <nav aria-label={st("الأقسام")} className="fr-boxes" data-shape={style} data-n={Math.min(list.length, 4)}>
        <ul>
          {list.map((c, i) => (
            <li key={c.id} className="fr-reveal" style={delay(Math.min(i, 7))}>
              <Link href={url(c)} className="fr-box group">
                <span className="fr-box-art">
                  <span className="fr-box-media">
                    <CategoryArt name={c.name} image={c.image} sizes={style === "square" ? "(max-width: 768px) 45vw, 25vw" : "180px"} className="fr-zoom" />
                  </span>
                  <Ribbon dir="v" className="fr-box-rv" />
                  {style === "square" && <Ribbon dir="h" className="fr-box-rh" />}
                  <Bow className="fr-box-bow" />
                </span>
                <span className="fr-box-name">{c.name}</span>
                <span className="fr-box-count">{st("{0} هدية", num(c.productCount))}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Band>
  );
}
