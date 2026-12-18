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
      <span className="bt-catcard-plate">
        <span className="bt-catcard-plate-name">{name}</span>
        <Rule className="bt-catcard-plate-rule" />
      </span>
    );
  }
  // A plain <img>: the whole picture at its own shape (next/image is unoptimized in this app anyway).
  // eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape
  return <img src={image} alt="" width={800} height={800} loading={eager ? "eager" : "lazy"} decoding="async" className="bt-catcard-img bt-zoom" />;
}

/** One category: its picture whole, then the name and how many pieces, so
 *  the name is never written over the merchant's art. */
export function CategoryCard({ category, storeSlug, eager, className, style }: { category: CategoryLink; storeSlug: string; eager?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <Link href={buildStoreUrl(storeSlug, `/categories/${category.slug}`)} className={cn("bt-catcard group", className)} style={style} data-plain={!category.image || undefined}>
      <span className="bt-catcard-art">
        <CategoryPicture name={category.name} image={category.image} eager={eager} />
      </span>
      <span className="bt-catcard-foot">
        <span className="min-w-0">
          <span className="bt-catcard-name">{category.name}</span>
          <span className="bt-catcard-count">{st("{0} منتج", num(category.productCount))}</span>
        </span>
        <span aria-hidden className="bt-catcard-go">
          <Arrow />
        </span>
      </span>
    </Link>
  );
}

/** One room: the category's photo filling a tall tile, its name, how many
 *  pieces and the lowest price low on the start over a soft shade, and a
 *  number in the corner like a showroom's floor plan. A category with no
 *  photo gets a walnut plate with its name. */
function RoomTile({ category, storeSlug, index, big }: { category: CategoryLink; storeSlug: string; index: number; big?: boolean }) {
  return (
    <Link href={buildStoreUrl(storeSlug, `/categories/${category.slug}`)} className="bt-roomtile group" data-big={big || undefined} data-plain={!category.image || undefined}>
      {category.image ? <CategoryArt name={category.name} image={category.image} sizes={big ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 50vw, 25vw"} className="bt-zoom" priority={index < 2} /> : <span aria-hidden className="bt-roomtile-plate" />}
      <span aria-hidden className="bt-roomtile-shade" />
      <span aria-hidden className="bt-roomtile-no">{String(index + 1).padStart(2, "0")}</span>
      <span className="bt-roomtile-foot">
        <span className="min-w-0">
          <span className="bt-roomtile-name">{category.name}</span>
          <span className="bt-roomtile-meta">
            {category.fromPrice != null && category.fromPrice > 0 ? st("{0} قطعة · من {1}", num(category.productCount), formatPrice(category.fromPrice)) : st("{0} قطعة", num(category.productCount))}
          </span>
        </span>
        <span aria-hidden className="bt-roomtile-go">
          <Arrow />
        </span>
      </span>
    </Link>
  );
}

/** Studio "square" on the home page (Beit's default): shop by room — the
 *  first category a tall tile, the next four around it (a bento); more than
 *  five fall into an even grid under it. Two on a phone, the first full width. */
function Rooms({ list, storeSlug, title }: { list: CategoryLink[]; storeSlug: string; title: string }) {
  const [first, ...rest] = list;
  const bento = rest.slice(0, 4);
  const more = rest.slice(4);
  return (
    <Band className="bt-section">
      <Wrap>
        <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
        <nav aria-label={st("الأقسام")}>
          <ul className="bt-rooms" data-n={1 + bento.length}>
            <li className="bt-reveal bt-rooms-big">
              <RoomTile category={first} storeSlug={storeSlug} index={0} big />
            </li>
            {bento.map((c, i) => (
              <li key={c.id} className="bt-reveal min-w-0" style={delay(i + 1)}>
                <RoomTile category={c} storeSlug={storeSlug} index={i + 1} />
              </li>
            ))}
          </ul>
          {more.length > 0 && (
            <ul className="bt-rooms-more">
              {more.map((c, i) => (
                <li key={c.id} className="bt-reveal min-w-0" style={delay(Math.min(i, 6))}>
                  <RoomTile category={c} storeSlug={storeSlug} index={i + 5} />
                </li>
              ))}
            </ul>
          )}
        </nav>
      </Wrap>
    </Band>
  );
}

/** The store's categories. Studio "category shape":
 *  square — shop by room: tall photo tiles in a bento with the count and the lowest price (theme default)
 *  circle — round thumbnails with the name under them
 *  pill   — one row of name pills with the count */
export default function Categories({ categories, storeSlug, style, title = st("تسوّق بالأوضة") }: { categories: CategoryLink[]; storeSlug: string; style: CategoryCardStyle; title?: string }) {
  const list = categories.filter((c) => c.productCount > 0).slice(0, 12);
  if (list.length === 0) return null;
  const url = (c: CategoryLink) => buildStoreUrl(storeSlug, `/categories/${c.slug}`);

  if (style === "pill") {
    return (
      <Band className="bt-section bt-section--tight">
        <Wrap>
          <nav aria-label={st("الأقسام")}>
            <ul className="bt-pills">
              {list.map((c, i) => (
                <li key={c.id} className="bt-reveal" style={delay(Math.min(i, 6))}>
                  <Link href={url(c)} className="bt-pill">
                    {c.name}
                    <span className="bt-num bt-pill-count">{num(c.productCount)}</span>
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
      <Band className="bt-section bt-section--tight">
        <Wrap>
          <SectionHead title={title} href={buildStoreUrl(storeSlug, "/categories")} linkLabel={st("كل الأقسام")} />
          <nav aria-label={st("الأقسام")}>
            <ul className="bt-rounds">
              {list.map((c, i) => (
                <li key={c.id} className="bt-reveal" style={delay(Math.min(i, 7))}>
                  <Link href={url(c)} className="bt-round group">
                    <span className="bt-round-media">
                      <CategoryArt name={c.name} image={c.image} sizes="140px" className="bt-zoom" />
                    </span>
                    <span className="bt-round-name">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Wrap>
      </Band>
    );
  }

  return <Rooms list={list} storeSlug={storeSlug} title={title} />;
}
