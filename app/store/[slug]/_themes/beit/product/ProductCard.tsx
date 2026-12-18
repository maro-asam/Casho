import Image from "next/image";
import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../../types";
import { PlateImage, Price, Rating, Swatches, delay, saveBadge } from "../ui";
import QuickAdd from "./QuickAdd";
import WishButton from "./WishButton";
import { st } from "@/lib/i18n/storefront";

/** Status from real data only: sold out, a real discount, or new. */
export function CardTag({ product, className }: { product: Pick<ProductCardData, "stock" | "price" | "compareAtPrice" | "isNew">; className?: string }) {
  if (product.stock <= 0)
    return (
      <span className={cn("bt-flag", className)} data-tone="out">
        {st("نفدت")}
      </span>
    );
  const off = saveBadge(product.price, product.compareAtPrice);
  if (off)
    return (
      <span className={cn("bt-flag", className)} data-tone="sale">
        {off}
      </span>
    );
  if (product.isNew)
    return (
      <span className={cn("bt-flag", className)} data-tone="new">
        {st("جديد")}
      </span>
    );
  return null;
}

/** Casho Beit's card, made to be understood at a glance: the piece on a
 *  soft plate (the second photo on hover), one tag from real data — sold out,
 *  the real discount or new — and the heart; under it the name, the price
 *  with the old one struck, and a clear "أضف للسلة" across the card (a piece
 *  with sizes or colors says "اختار" and opens its quick view). Its look
 *  follows the Studio "product card" setting through `[data-card]` on the
 *  store root — the button under it (default), bare with a round button on
 *  the photo, centered, or a raised card; the ratio and columns follow too. */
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
    <article className={cn("bt-card bt-reveal group", className)} style={delay(Math.min(index, 5))} data-soldout={soldOut || undefined}>
      <div className="bt-card-media" style={{ aspectRatio: "var(--store-img-ratio, 1 / 1)" }}>
        <PlateImage src={product.image} priority={priority} sizes={sizes} className={cn("bt-card-img", product.hoverImage && "has-swap")} />
        {product.hoverImage && <Image src={product.hoverImage} alt="" fill sizes={sizes} loading="lazy" className="bt-card-img2 object-cover" />}
        <CardTag product={product} className="bt-card-flag" />
        <WishButton storeSlug={storeSlug} productId={product.id} name={product.name} className="bt-card-wish" />
      </div>

      <div className="bt-card-body">
        {product.categoryName && <p className="bt-card-kicker">{product.categoryName}</p>}
        <h3 className="bt-card-title">
          <Link href={href} title={product.name} className="bt-cover-link">
            {product.name}
          </Link>
        </h3>
        {product.rating && <Rating value={product.rating.average} count={product.rating.count} className="bt-card-rating" />}
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" save={false} className="bt-card-price" />
        {product.colors.length > 1 && <Swatches colors={product.colors} className="bt-card-swatches" />}
      </div>

      <QuickAdd storeSlug={storeSlug} product={product} className="bt-card-add" />
    </article>
  );
}

/** Product grid (2 → 3 → the merchant's columns). */
export function ProductGrid({ products, storeSlug, priorityCount = 0, className }: { products: ProductCardData[]; storeSlug: string; priorityCount?: number; className?: string }) {
  return (
    <ul className={cn("bt-pgrid", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} storeSlug={storeSlug} priority={i < priorityCount} index={i} />
        </li>
      ))}
    </ul>
  );
}
