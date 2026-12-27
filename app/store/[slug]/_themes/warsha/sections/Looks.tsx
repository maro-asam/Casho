import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoryCardStyle } from "@/types/store-theme.types";
import type { CategoryLink } from "../../types";
import { Band, CategoryArt, SectionHead, Wrap, delay, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** Categories. Studio "category shape":
 *  square — parts drawers: the photo over a label holder with the count (theme default)
 *  circle — round portraits with the name under them
 *  pill   — one row of outlined name pills */
export default function Looks({ categories, storeSlug, style, title = st("تسوّق حسب القسم") }: { categories: CategoryLink[]; storeSlug: string; style: CategoryCardStyle; title?: string }) {
  const list = categories.filter((c) => c.productCount > 0).slice(0, 12);
  if (list.length === 0) return null;
  const url = (c: CategoryLink) => buildStoreUrl(storeSlug, `/categories/${c.slug}`);

  if (style === "pill") {
    return (
      <Band className="ws-section ws-section--tight">
        <Wrap>
          <nav aria-label={st("الأقسام")}>
            <ul className="ws-pills">
              {list.map((c, i) => (
                <li key={c.id} className="ws-reveal" style={delay(Math.min(i, 6))}>
                  <Link href={url(c)} className="ws-pill">
                    {c.name}
                    <span className="ws-num text-(--ws-ink-3)">{num(c.productCount)}</span>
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
    <Band className="ws-section">
      <Wrap>
        <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
      </Wrap>
      <nav aria-label={st("الأقسام")} className="ws-looks" data-shape={style} data-n={Math.min(list.length, 4)}>
        <ul>
          {list.map((c, i) => (
            <li key={c.id} className="ws-reveal" style={delay(Math.min(i, 7))}>
              <Link href={url(c)} className="ws-look group">
                <span className="ws-look-art">
                  <CategoryArt name={c.name} image={c.image} sizes={style === "square" ? "(max-width: 768px) 45vw, 25vw" : "160px"} className="ws-zoom" />
                </span>
                {style === "square" ? (
                  <span className="ws-drawer-label">
                    <span className="min-w-0">
                      <strong>{c.name}</strong>
                      <small>{st("{0} منتج", num(c.productCount))}</small>
                    </span>
                    <i aria-hidden />
                  </span>
                ) : (
                  <span className="ws-look-name">{c.name}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Band>
  );
}
