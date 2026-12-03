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
      <span className="mw-catcard-plate">
        <span className="mw-catcard-plate-name">{name}</span>
        <Wave className="mw-catcard-plate-wave" />
      </span>
    );
  }
  // A plain <img>: the whole picture at its own shape (next/image is unoptimized in this app anyway).
  // eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape
  return <img src={image} alt="" width={800} height={800} loading={eager ? "eager" : "lazy"} decoding="async" className="mw-catcard-img mw-zoom" />;
}

/** One category: its picture whole, then the name and how many pieces, so
 *  the name is never written over the merchant's art. */
export function CategoryCard({ category, storeSlug, eager, className, style }: { category: CategoryLink; storeSlug: string; eager?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <Link href={buildStoreUrl(storeSlug, `/categories/${category.slug}`)} className={cn("mw-catcard group", className)} style={style} data-plain={!category.image || undefined}>
      <span className="mw-catcard-art">
        <CategoryPicture name={category.name} image={category.image} eager={eager} />
      </span>
      <span className="mw-catcard-foot">
        <span className="min-w-0">
          <span className="mw-catcard-name">{category.name}</span>
          <span className="mw-catcard-count">{st("{0} منتج", num(category.productCount))}</span>
        </span>
        <span aria-hidden className="mw-catcard-go">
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
      <Band className="mw-section mw-section--tight">
        <Wrap>
          <nav aria-label={st("الأقسام")}>
            <ul className="mw-pills">
              {list.map((c, i) => (
                <li key={c.id} className="mw-reveal" style={delay(Math.min(i, 6))}>
                  <Link href={url(c)} className="mw-pill">
                    {c.name}
                    <span className="mw-num mw-pill-count">{num(c.productCount)}</span>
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
      <Band className="mw-section mw-section--tight">
        <Wrap>
          <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
          <nav aria-label={st("الأقسام")}>
            <ul className="mw-rounds">
              {list.map((c, i) => (
                <li key={c.id} className="mw-reveal" style={delay(Math.min(i, 7))}>
                  <Link href={url(c)} className="mw-round group">
                    <span className="mw-round-media">
                      <CategoryArt name={c.name} image={c.image} sizes="140px" className="mw-zoom" />
                    </span>
                    <span className="mw-round-name">{c.name}</span>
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
    <Band className="mw-section">
      <Wrap>
        <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
      </Wrap>
      <nav aria-label={st("الأقسام")} className="mw-wrap">
        <ArtShape className="mw-cats" data-n={Math.min(list.length, 4)} data-many={list.length > 4 ? "" : undefined} data-row="">
          <ul>
            {list.map((c, i) => (
              <li key={c.id} className="mw-reveal min-w-0" style={delay(Math.min(i, 7))}>
                <CategoryCard category={c} storeSlug={storeSlug} eager={i < 2} />
              </li>
            ))}
          </ul>
        </ArtShape>
      </nav>
    </Band>
  );
}
