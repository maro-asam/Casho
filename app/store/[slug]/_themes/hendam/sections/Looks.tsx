import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoryCardStyle } from "@/types/store-theme.types";
import type { CategoryLink } from "../../types";
import { Band, CategoryArt, SectionHead, Wrap, delay, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** Collections as looks. Studio "category shape":
 *  square — tall portrait photos with the name under each, a rack of looks (theme default)
 *  circle — round portraits with the name under them
 *  pill   — one row of outlined name pills */
export default function Looks({ categories, storeSlug, style, title = st("تسوّق حسب القسم") }: { categories: CategoryLink[]; storeSlug: string; style: CategoryCardStyle; title?: string }) {
  const list = categories.filter((c) => c.productCount > 0).slice(0, 12);
  if (list.length === 0) return null;
  const url = (c: CategoryLink) => buildStoreUrl(storeSlug, `/categories/${c.slug}`);

  if (style === "pill") {
    return (
      <Band className="hd-section hd-section--tight">
        <Wrap>
          <nav aria-label={st("المجموعات")}>
            <ul className="hd-pills">
              {list.map((c, i) => (
                <li key={c.id} className="hd-reveal" style={delay(Math.min(i, 6))}>
                  <Link href={url(c)} className="hd-pill">
                    {c.name}
                    <span className="hd-num text-(--hd-ink-3)">{num(c.productCount)}</span>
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
    <Band className="hd-section">
      <Wrap>
        <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
      </Wrap>
      <nav aria-label={st("المجموعات")} className="hd-looks" data-shape={style} data-n={Math.min(list.length, 4)}>
        <ul>
          {list.map((c, i) => (
            <li key={c.id} className="hd-reveal" style={delay(Math.min(i, 7))}>
              <Link href={url(c)} className="hd-look group">
                <span className="hd-look-art">
                  <CategoryArt name={c.name} image={c.image} sizes={style === "square" ? "(max-width: 768px) 45vw, 25vw" : "160px"} className="hd-zoom" />
                </span>
                <span className="hd-look-name">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Band>
  );
}
