import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { CategoryCardStyle } from "@/types/store-theme.types";
import type { CategoryLink } from "../../types";
import { Arrow, Band, CategoryArt, SectionHead, Wave, Wrap, delay, num } from "../ui";
import ArtShape from "./ArtShape";
import { st } from "@/lib/i18n/storefront";

/** A category's picture whole, at its own shape — merchants often design it
 *  with words of its own — or its initial on a plate when it has none. */
export function CategoryPicture({ name, image, eager }: { name: string; image: string | null; eager?: boolean }) {
  if (!image) {
    // Theme's own plate (not merchant art), so the name may sit on it.
    return (
      <span className="ns-catcard-plate">
        <span className="ns-catcard-plate-name">{name}</span>
        <Wave className="ns-catcard-plate-wave" />
      </span>
    );
  }
  // A plain <img>: the whole picture at its own shape (next/image is unoptimized in this app anyway).
  // eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape
  return <img src={image} alt="" width={800} height={800} loading={eager ? "eager" : "lazy"} decoding="async" className="ns-catcard-img ns-zoom" />;
}

/** One category: its picture whole, then the name and how many pieces, so
 *  the name is never written over the merchant's art. */
export function CategoryCard({ category, storeSlug, eager, className, style }: { category: CategoryLink; storeSlug: string; eager?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <Link href={buildStoreUrl(storeSlug, `/categories/${category.slug}`)} className={cn("ns-catcard group", className)} style={style} data-plain={!category.image || undefined}>
      <span className="ns-catcard-art">
        <CategoryPicture name={category.name} image={category.image} eager={eager} />
      </span>
      <span className="ns-catcard-foot">
        <span className="min-w-0">
          <span className="ns-catcard-name">{category.name}</span>
          <span className="ns-catcard-count">{st("{0} منتج", num(category.productCount))}</span>
        </span>
        <span aria-hidden className="ns-catcard-go">
          <Arrow />
        </span>
      </span>
    </Link>
  );
}

/** The store's categories. Studio "category shape":
 *  square — each category's picture whole, at its own shape, the name under
 *           it; wide designed art gets fewer, larger columns (theme default)
 *  circle — round thumbnails with the name under them, for stores with plain photos
 *  pill   — one row of name pills with the count */
export default function Categories({ categories, storeSlug, style, title = st("الأقسام") }: { categories: CategoryLink[]; storeSlug: string; style: CategoryCardStyle; title?: string }) {
  const list = categories.filter((c) => c.productCount > 0).slice(0, 12);
  if (list.length === 0) return null;
  const url = (c: CategoryLink) => buildStoreUrl(storeSlug, `/categories/${c.slug}`);

  if (style === "pill") {
    return (
      <Band className="ns-section ns-section--tight">
        <Wrap>
          <nav aria-label={st("الأقسام")}>
            <ul className="ns-pills">
              {list.map((c, i) => (
                <li key={c.id} className="ns-reveal" style={delay(Math.min(i, 6))}>
                  <Link href={url(c)} className="ns-pill">
                    {c.name}
                    <span className="ns-num ns-pill-count">{num(c.productCount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Wrap>
      </Band>
    );
  }

  if (style === "circle") {
    return (
      <Band className="ns-section ns-section--tight">
        <Wrap>
          <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
          <nav aria-label={st("الأقسام")}>
            <ul className="ns-rounds">
              {list.map((c, i) => (
                <li key={c.id} className="ns-reveal" style={delay(Math.min(i, 7))}>
                  <Link href={url(c)} className="ns-round group">
                    <span className="ns-round-media">
                      <CategoryArt name={c.name} image={c.image} sizes="140px" className="ns-zoom" />
                    </span>
                    <span className="ns-round-name">{c.name}</span>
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
    <Band className="ns-section">
      <Wrap>
        <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
      </Wrap>
      <nav aria-label={st("الأقسام")} className="ns-wrap">
        <ArtShape className="ns-cats" data-n={Math.min(list.length, 4)} data-many={list.length > 4 ? "" : undefined} data-row="">
          <ul>
            {list.map((c, i) => (
              <li key={c.id} className="ns-reveal min-w-0" style={delay(Math.min(i, 7))}>
                <CategoryCard category={c} storeSlug={storeSlug} eager={i < 2} />
              </li>
            ))}
          </ul>
        </ArtShape>
      </nav>
    </Band>
  );
}
