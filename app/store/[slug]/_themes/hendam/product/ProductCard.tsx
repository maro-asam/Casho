import Image from "next/image";
import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../../types";
import { PlateImage, Price, Rating, Swatches, delay } from "../ui";
import QuickAdd from "./QuickAdd";
import WishButton from "./WishButton";
import { st } from "@/lib/i18n/storefront";

/** Corner tag from real data only: sold out, on sale, or new. */
export function CardTag({ product, className }: { product: Pick<ProductCardData, "stock" | "price" | "compareAtPrice" | "isNew">; className?: string }) {
  const sale = !!product.compareAtPrice && product.compareAtPrice > product.price;
  if (product.stock <= 0)
    return (
      <span className={cn("hd-tag", className)} data-tone="out">
        {st("نفدت")}
      </span>
    );
  if (sale)
    return (
      <span className={cn("hd-tag", className)} data-tone="sale">
        {st("خصم")}
      </span>
    );
  if (product.isNew)
    return (
      <span className={cn("hd-tag", className)} data-tone="new">
        {st("جديد")}
      </span>
    );
  return null;
}

/** Casho Hendam's card: a tall photo on a stone plate whose second photo
 *  fades in on hover, the tag square in the end corner, quick view rising as
 *  a pill; under it the name, the prices with the real saving, and the
 *  colors as dots. Its look follows the Studio "product card" setting through
 *  `[data-card]` on the store root — bare (default), framed, centered or ink;
 *  the photo ratio and the columns follow the Studio too. */
export default function ProductCard({
  product,
  storeSlug,
  priority,
  index = 0,
  sizes = "(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 20vw",
  className,
}: {
  product: ProductCardData;
  storeSlug: string;
  priority?: boolean;
  /** Position in its grid — staggers the reveal. */
  index?: number;
  sizes?: string;
  className?: string;
}) {
  const href = buildStoreUrl(storeSlug, `/products/${product.slug}`);
  const soldOut = product.stock <= 0;

  return (
    <article className={cn("hd-card hd-reveal group", className)} style={delay(Math.min(index, 5))} data-soldout={soldOut || undefined}>
      <div className="hd-card-media" style={{ aspectRatio: "var(--store-img-ratio, 3 / 4)" }}>
        <PlateImage src={product.image} priority={priority} sizes={sizes} className={cn("hd-card-img", product.hoverImage && "has-swap")} />
        {product.hoverImage && <Image src={product.hoverImage} alt="" fill sizes={sizes} loading="lazy" className="hd-card-img2 object-cover" />}
        <CardTag product={product} className="hd-card-tag" />
        <WishButton storeSlug={storeSlug} productId={product.id} name={product.name} className="hd-card-wish" />
        <QuickAdd storeSlug={storeSlug} product={product} className="hd-card-quick" />
      </div>

      <div className="hd-card-body">
        <h3 className="hd-card-title">
          <Link href={href} title={product.name} className="hd-cover-link">
            {product.name}
          </Link>
        </h3>
        {product.brand && <p className="hd-card-kicker">{product.brand}</p>}
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" className="hd-card-price" />
        {product.colors.length > 1 && <Swatches colors={product.colors} className="hd-card-swatches" />}
        {product.rating && <Rating value={product.rating.average} count={product.rating.count} className="hd-card-rating" />}
      </div>
    </article>
  );
}

/** Product grid (2 → 3 → the merchant's columns). */
export function ProductGrid({ products, storeSlug, priorityCount = 0, className }: { products: ProductCardData[]; storeSlug: string; priorityCount?: number; className?: string }) {
  return (
    <ul className={cn("hd-pgrid", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} storeSlug={storeSlug} priority={i < priorityCount} index={i} />
        </li>
      ))}
    </ul>
  );
}
