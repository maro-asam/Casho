import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { CategoryCardStyle } from "@/types/store-theme.types";
import type { CategoryLink } from "../../types";
import { Arrow, Band, CategoryArt, SectionHead, Rule, Wrap, delay, num } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** A category's picture whole, at its own shape — merchants often design it
 *  with words of its own — or its initial on a plate when it has none. */
export function CategoryPicture({ name, image, eager }: { name: string; image: string | null; eager?: boolean }) {
  if (!image) {
    // Theme's own plate (not merchant art), so the name may sit on it.
    return (
      <span className="wq-catcard-plate">
        <span className="wq-catcard-plate-name">{name}</span>
        <Rule className="wq-catcard-plate-rule" />
      </span>
    );
  }
  // A plain <img>: the whole picture at its own shape (next/image is unoptimized in this app anyway).
  // eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape
  return <img src={image} alt="" width={800} height={800} loading={eager ? "eager" : "lazy"} decoding="async" className="wq-catcard-img wq-zoom" />;
}

/** One category: its picture whole, then the name and how many pieces, so
 *  the name is never written over the merchant's art. */
export function CategoryCard({ category, storeSlug, eager, className, style }: { category: CategoryLink; storeSlug: string; eager?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <Link href={buildStoreUrl(storeSlug, `/categories/${category.slug}`)} className={cn("wq-catcard group", className)} style={style} data-plain={!category.image || undefined}>
      <span className="wq-catcard-art">
        <CategoryPicture name={category.name} image={category.image} eager={eager} />
      </span>
      <span className="wq-catcard-foot">
        <span className="min-w-0">
          <span className="wq-catcard-name">{category.name}</span>
          <span className="wq-catcard-count">{st("{0} منتج", num(category.productCount))}</span>
        </span>
        <span aria-hidden className="wq-catcard-go">
          <Arrow />
        </span>
      </span>
    </Link>
  );
}

/** One sticky note: a square of colored paper, a little crooked, held by a
 *  strip of tape. The category's photo sits on it like a cut-out (whole, never
 *  cropped), its name written by hand under it with how many products and
 *  the lowest price. Pointing at it straightens and lifts it. A category with
 *  no photo gets its name written large instead. */
function StickyNote({ category, storeSlug, index }: { category: CategoryLink; storeSlug: string; index: number }) {
  return (
    <Link href={buildStoreUrl(storeSlug, `/categories/${category.slug}`)} className="wq-sticky group" data-tint={index % 6} data-plain={!category.image || undefined}>
      <span aria-hidden className="wq-tape" />
      <span className="wq-sticky-art">
        {category.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape
          <img src={category.image} alt="" width={600} height={600} loading={index < 4 ? "eager" : "lazy"} decoding="async" className="wq-sticky-img" />
        ) : (
          <span className="wq-sticky-initial">{[...category.name.trim()][0]}</span>
        )}
      </span>
      <span className="wq-sticky-name">{category.name}</span>
      <span className="wq-sticky-meta">
        {category.fromPrice != null && category.fromPrice > 0 ? st("{0} منتج · من {1}", num(category.productCount), formatPrice(category.fromPrice)) : st("{0} منتج", num(category.productCount))}
      </span>
    </Link>
  );
}

/** Studio "square" on the home page (Waraq's default): the categories as
 *  sticky notes on the desk — a swipe row on phones, a wrapping board from
 *  tablets up. */
function StickyBoard({ list, storeSlug, title }: { list: CategoryLink[]; storeSlug: string; title: string }) {
  return (
    <Band className="wq-section">
      <Wrap>
        <SectionHead kicker={st("من فين تبدأ؟")} title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
        <nav aria-label={st("الأقسام")} className="relative">
          <ul className="wq-board">
            {list.map((c, i) => (
              <li key={c.id} className="wq-reveal min-w-0" style={delay(Math.min(i, 6))}>
                <StickyNote category={c} storeSlug={storeSlug} index={i} />
              </li>
            ))}
          </ul>
        </nav>
      </Wrap>
    </Band>
  );
}

/** The store's categories. Studio "category shape":
 *  square — sticky notes on the desk with the count and the lowest price (theme default)
 *  circle — round thumbnails with the name under them
 *  pill   — one row of name pills with the count */
export default function Categories({ categories, storeSlug, style, title = st("تسوّق بالأقسام") }: { categories: CategoryLink[]; storeSlug: string; style: CategoryCardStyle; title?: string }) {
  const list = categories.filter((c) => c.productCount > 0).slice(0, 12);
  if (list.length === 0) return null;
  const url = (c: CategoryLink) => buildStoreUrl(storeSlug, `/categories/${c.slug}`);

  if (style === "pill") {
    return (
      <Band className="wq-section wq-section--tight">
        <Wrap>
          <nav aria-label={st("الأقسام")}>
            <ul className="wq-pills">
              {list.map((c, i) => (
                <li key={c.id} className="wq-reveal" style={delay(Math.min(i, 6))}>
                  <Link href={url(c)} className="wq-pill">
                    {c.name}
                    <span className="wq-num wq-pill-count">{num(c.productCount)}</span>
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
      <Band className="wq-section wq-section--tight">
        <Wrap>
          <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
          <nav aria-label={st("الأقسام")}>
            <ul className="wq-rounds">
              {list.map((c, i) => (
                <li key={c.id} className="wq-reveal" style={delay(Math.min(i, 7))}>
                  <Link href={url(c)} className="wq-round group">
                    <span className="wq-round-media">
                      <CategoryArt name={c.name} image={c.image} sizes="140px" className="wq-zoom" />
                    </span>
                    <span className="wq-round-name">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Wrap>
      </Band>
    );
  }

  return <StickyBoard list={list} storeSlug={storeSlug} title={title} />;
}
