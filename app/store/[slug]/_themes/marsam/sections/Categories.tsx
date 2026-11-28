import Link from "next/link";
import { Eye } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoryCardStyle } from "@/types/store-theme.types";
import type { CategoryLink } from "../../types";
import { Band, CategoryArt, Handles, SectionHead, Wrap, delay, num, num2 } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** Studio "category shape":
 *  square — frames on the canvas: the name above each as a frame label, the
 *           count in a corner, the selection box on hover (theme default)
 *  circle — swatches: round crops like a color palette, the name under each
 *  pill   — the layers panel: a numbered list with the count and the price it
 *           starts from, a preview sliding in on hover */
export default function Categories({ categories, storeSlug, style }: { categories: CategoryLink[]; storeSlug: string; style: CategoryCardStyle }) {
  const list = categories.filter((c) => c.productCount > 0).slice(0, 12);
  if (list.length === 0) return null;
  const href = (c: CategoryLink) => buildStoreUrl(storeSlug, `/categories/${c.slug}`);
  const head = <SectionHead kicker={st("الأقسام")} index={1} title={st("اختار من أقسامنا")} href={buildStoreUrl(storeSlug, "/categories")} />;

  if (style === "pill")
    return (
      <Band tone="alt" className="ms-section">
        <Wrap>
          {head}
          <ul className="ms-layers" aria-label={st("الأقسام")}>
            {list.map((c, i) => (
              <li key={c.id} className="ms-reveal" style={delay(Math.min(i, 5))}>
                <Link href={href(c)} className="ms-layer group">
                  <span className="ms-layer-n ms-num">{num2(i + 1)}</span>
                  <span className="ms-layer-icon" aria-hidden>
                    #
                  </span>
                  <span className="ms-layer-name">{c.name}</span>
                  <span className="ms-layer-meta">{c.fromPrice ? st("من {0}", formatPrice(c.fromPrice)) : st("{0} منتج", num(c.productCount))}</span>
                  <Eye aria-hidden className="ms-layer-eye" />
                  {c.image && (
                    <span className="ms-layer-peek" aria-hidden>
                      <CategoryArt name={c.name} image={c.image} sizes="12rem" />
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </Wrap>
      </Band>
    );

  if (style === "circle")
    return (
      <Band className="ms-section">
        <Wrap>{head}</Wrap>
        <ul className="ms-swatches ms-shelf" aria-label={st("الأقسام")}>
          {list.map((c, i) => (
            <li key={c.id} className="ms-reveal" style={delay(Math.min(i, 6))}>
              <Link href={href(c)} className="ms-swatchitem group">
                <span className="ms-swatchitem-art">
                  <CategoryArt name={c.name} image={c.image} sizes="(max-width: 768px) 40vw, 12rem" className="ms-zoom" />
                </span>
                <span className="ms-display mt-4 block truncate text-center text-[1rem] text-(--ms-ink)">{c.name}</span>
                <span className="ms-mono block text-center text-[0.6875rem] text-(--ms-ink-3)">{st("{0} منتج", num(c.productCount))}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Band>
    );

  return (
    <Band tone="dots" className="ms-section">
      <Wrap>
        {head}
        <ul className="ms-catframes" data-n={Math.min(list.length, 8)}>
          {list.slice(0, 8).map((c, i) => (
            <li key={c.id} className="ms-reveal min-w-0" style={delay(Math.min(i, 5))}>
              <Link href={href(c)} className="ms-catframe group">
                <span className="ms-catframe-label">
                  <span aria-hidden>#</span>
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="ms-catframe-media">
                  <CategoryArt name={c.name} image={c.image} sizes="(max-width: 768px) 50vw, 25vw" className="ms-zoom" />
                  <Handles />
                  <span className="ms-catframe-count ms-num">{st("{0} منتج", num(c.productCount))}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Wrap>
    </Band>
  );
}
