import Image from "next/image";
import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../../types";
import { PlateImage, Price, PriceTag, Rating, Swatches, delay, discountPercent } from "../ui";
import QuickAdd from "./QuickAdd";
import WishButton from "./WishButton";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** Status from real data only: sold out or new (a sale shows on the tag). */
export function CardTag({ product, className }: { product: Pick<ProductCardData, "stock" | "price" | "compareAtPrice" | "isNew">; className?: string }) {
  if (product.stock <= 0)
    return (
      <span className={cn("fr-flag", className)} data-tone="out">
        {st("نفدت")}
      </span>
    );
  if (product.isNew)
    return (
      <span className={cn("fr-flag", className)} data-tone="new">
        {st("جديد")}
      </span>
    );
  return null;
}

/** Casho Farha's card: the gift on a soft paper plate with its price on a
 *  gift tag hung by a string from the corner (the ribbon's color with the old
 *  price over it for a real discount); the second photo fades in on hover,
 *  the favorite heart on the end, the add button rising from the corner;
 *  under it the name, the kind and the rating. Its look follows the Studio
 *  "product card" setting through `[data-card]` on the store root — the tag
 *  (default), bare, centered or wine; the photo ratio and the columns follow
 *  the Studio too. */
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
  const off = discountPercent(product.price, product.compareAtPrice);

  return (
    <article className={cn("fr-card fr-reveal group", className)} style={delay(Math.min(index, 5))} data-soldout={soldOut || undefined}>
      <div className="fr-card-media" style={{ aspectRatio: "var(--store-img-ratio, 1 / 1)" }}>
        <PlateImage src={product.image} priority={priority} sizes={sizes} className={cn("fr-card-img", product.hoverImage && "has-swap")} />
        {product.hoverImage && <Image src={product.hoverImage} alt="" fill sizes={sizes} loading="lazy" className="fr-card-img2 object-cover" />}
        <PriceTag price={product.price} compareAt={product.compareAtPrice} className="fr-card-tag" />
        <CardTag product={product} className="fr-card-flag" />
        <WishButton storeSlug={storeSlug} productId={product.id} name={product.name} className="fr-card-wish" />
        <QuickAdd storeSlug={storeSlug} product={product} className="fr-card-quick" />
      </div>

      <div className="fr-card-body">
        {product.categoryName && <p className="fr-card-kicker">{product.categoryName}</p>}
        <h3 className="fr-card-title">
          <Link href={href} title={product.name} className="fr-cover-link">
            {product.name}
          </Link>
        </h3>
        {/* Bare / centered / wine cards set the price here instead of the tag. */}
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" save={false} className="fr-card-price" />
        {off > 0 && <p className="fr-card-save">{st("وفّر {0}", formatPrice(product.compareAtPrice! - product.price))}</p>}
        {product.colors.length > 1 && <Swatches colors={product.colors} className="fr-card-swatches" />}
        {product.rating && <Rating value={product.rating.average} count={product.rating.count} className="fr-card-rating" />}
      </div>
    </article>
  );
}

/** Product grid (2 → 3 → the merchant's columns). */
export function ProductGrid({ products, storeSlug, priorityCount = 0, className }: { products: ProductCardData[]; storeSlug: string; priorityCount?: number; className?: string }) {
  return (
    <ul className={cn("fr-pgrid", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} storeSlug={storeSlug} priority={i < priorityCount} index={i} />
        </li>
      ))}
    </ul>
  );
}
