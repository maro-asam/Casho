import Image from "next/image";
import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../../types";
import { PlateImage, Price, Rating, Swatches, delay, discountPercent, num } from "../ui";
import { sizeQuickFits } from "../lib/clothes";
import SizeQuick from "./SizeQuick";
import QuickAdd from "./QuickAdd";
import WishButton from "./WishButton";
import { st } from "@/lib/i18n/storefront";

/** Corner tags from real data only: sold out; or the real discount ("-20%")
 *  and "جديد" together. */
export function CardTag({ product, className }: { product: Pick<ProductCardData, "stock" | "price" | "compareAtPrice" | "isNew">; className?: string }) {
  if (product.stock <= 0)
    return (
      <span className={cn("cl-tags", className)}>
        <span className="cl-tag" data-tone="out">
          {st("نفدت")}
        </span>
      </span>
    );
  const off = discountPercent(product.price, product.compareAtPrice);
  if (!off && !product.isNew) return null;
  return (
    <span className={cn("cl-tags", className)}>
      {off > 0 && (
        <span className="cl-tag" data-tone="sale">
          <span className="sr-only">{st("خصم")} </span>
          <bdi dir="ltr">-{num(off)}%</bdi>
        </span>
      )}
      {product.isNew && (
        <span className="cl-tag" data-tone="new">
          {st("جديد")}
        </span>
      )}
    </span>
  );
}

/** "فاضل ٣ بس" under the photo when the real stock runs low (Studio switch
 *  `stockCount`, off = `data-stock-count="off"` on the store root). */
export function LowStock({ stock, className }: { stock: number; className?: string }) {
  if (stock <= 0 || stock > 5) return null;
  return (
    <span className={cn("cl-lowstock", className)}>
      <span aria-hidden className="cl-lowstock-dot" />
      {stock === 1 ? st("آخر قطعة") : st("فاضل {0} بس", num(stock))}
    </span>
  );
}

/** Casho Clothes's card: a tall photo on a rounded plate whose second photo
 *  slides in on hover, the real discount and "جديد" as pills in the corner,
 *  "فاضل N بس" when stock is low, and the sizes rising over the photo to add
 *  in one tap (quick view for pieces with colors to pick); under it the name,
 *  the prices with the real saving, and the colors as dots. Its look follows the Studio "product card" setting through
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
    <article className={cn("cl-card cl-reveal group", className)} style={delay(Math.min(index, 5))} data-soldout={soldOut || undefined}>
      <div className="cl-card-media" style={{ aspectRatio: "var(--store-img-ratio, 3 / 4)" }}>
        <PlateImage src={product.image} priority={priority} sizes={sizes} className={cn("cl-card-img", product.hoverImage && "has-swap")} />
        {product.hoverImage && <Image src={product.hoverImage} alt="" fill sizes={sizes} loading="lazy" className="cl-card-img2 object-cover" />}
        <CardTag product={product} className="cl-card-tag" />
        <WishButton storeSlug={storeSlug} productId={product.id} name={product.name} className="cl-card-wish" />
        {sizeQuickFits(product) ? <SizeQuick storeSlug={storeSlug} product={product} className="cl-card-sizes" /> : <QuickAdd storeSlug={storeSlug} product={product} className="cl-card-quick" />}
        <LowStock stock={product.stock} className="cl-card-low" />
      </div>

      <div className="cl-card-body">
        <h3 className="cl-card-title">
          <Link href={href} title={product.name} className="cl-cover-link">
            {product.name}
          </Link>
        </h3>
        {product.brand && <p className="cl-card-kicker">{product.brand}</p>}
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" className="cl-card-price" />
        {product.colors.length > 1 && <Swatches colors={product.colors} className="cl-card-swatches" />}
        {product.rating && <Rating value={product.rating.average} count={product.rating.count} className="cl-card-rating" />}
      </div>
    </article>
  );
}

/** Product grid (2 → 3 → the merchant's columns). */
export function ProductGrid({ products, storeSlug, priorityCount = 0, className }: { products: ProductCardData[]; storeSlug: string; priorityCount?: number; className?: string }) {
  return (
    <ul className={cn("cl-pgrid", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} storeSlug={storeSlug} priority={i < priorityCount} index={i} />
        </li>
      ))}
    </ul>
  );
}
