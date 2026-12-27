import Image from "next/image";
import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../../types";
import { PlateImage, Price, Rating, Swatches, delay, discountPercent, num } from "../ui";
import { sizeQuickFits } from "../lib/warsha";
import SizeQuick from "./SizeQuick";
import QuickAdd from "./QuickAdd";
import WishButton from "./WishButton";
import FitBadge from "../fit/FitBadge";
import { readFitment } from "@/lib/products/fitment";
import { st } from "@/lib/i18n/storefront";

/** Corner tags from real data only: sold out; or the real discount ("-20%")
 *  and "جديد" together. */
export function CardTag({ product, className }: { product: Pick<ProductCardData, "stock" | "price" | "compareAtPrice" | "isNew">; className?: string }) {
  if (product.stock <= 0)
    return (
      <span className={cn("ws-tags", className)}>
        <span className="ws-tag" data-tone="out">
          {st("نفدت")}
        </span>
      </span>
    );
  const off = discountPercent(product.price, product.compareAtPrice);
  if (!off && !product.isNew) return null;
  return (
    <span className={cn("ws-tags", className)}>
      {off > 0 && (
        <span className="ws-tag" data-tone="sale">
          <span className="sr-only">{st("خصم")} </span>
          <bdi dir="ltr">-{num(off)}%</bdi>
        </span>
      )}
      {product.isNew && (
        <span className="ws-tag" data-tone="new">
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
    <span className={cn("ws-lowstock", className)}>
      <span aria-hidden className="ws-lowstock-dot" />
      {stock === 1 ? st("آخر قطعة") : st("فاضل {0} بس", num(stock))}
    </span>
  );
}

/** Casho Warsha's card, a page from a parts catalogue: the photo on a plate
 *  with the real discount in the corner and «يناسبك» when the product fits the
 *  shopper's saved model, then the brand, the name, two of the merchant's own
 *  details as label / value lines, and the price beside a square add button.
 *  Its look follows the Studio "product card" setting through `[data-card]`. */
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
  const bySize = sizeQuickFits(product);
  const { fits, universal, rest } = readFitment(product.attributes);
  // Up to two of the merchant's own details, as on a catalogue sheet.
  const facts = rest.filter((a) => a.value.length <= 28).slice(0, 2);

  return (
    <article className={cn("ws-card ws-reveal group", className)} style={delay(Math.min(index, 5))} data-soldout={soldOut || undefined}>
      <div className="ws-card-media" style={{ aspectRatio: "var(--store-img-ratio, 1 / 1)" }}>
        <PlateImage src={product.image} priority={priority} sizes={sizes} className={cn("ws-card-img", product.hoverImage && "has-swap")} />
        {product.hoverImage && <Image src={product.hoverImage} alt="" fill sizes={sizes} loading="lazy" className="ws-card-img2 object-cover" />}
        <CardTag product={product} className="ws-card-tag" />
        <WishButton storeSlug={storeSlug} productId={product.id} name={product.name} className="ws-card-wish" />
        {bySize && <SizeQuick storeSlug={storeSlug} product={product} className="ws-card-sizes" />}
        <LowStock stock={product.stock} className="ws-card-low" />
        <FitBadge storeSlug={storeSlug} fits={fits} universal={universal} />
      </div>

      <div className="ws-card-body">
        <p className="ws-card-kicker">{product.brand || product.categoryName}</p>
        <h3 className="ws-card-title">
          <Link href={href} title={product.name} className="ws-cover-link">
            {product.name}
          </Link>
        </h3>
        {facts.length > 0 && (
          <dl className="ws-card-facts">
            {facts.map((a) => (
              <div key={a.key}>
                <dt>{a.key}</dt>
                <dd>{a.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" className="ws-card-price" />
        {product.colors.length > 1 && <Swatches colors={product.colors} className="ws-card-swatches" />}
        {product.rating && <Rating value={product.rating.average} count={product.rating.count} className="ws-card-rating" />}
      </div>
      {!bySize && <QuickAdd storeSlug={storeSlug} product={product} className="ws-card-quick" />}
    </article>
  );
}

/** Product grid (2 → 3 → the merchant's columns). */
export function ProductGrid({ products, storeSlug, priorityCount = 0, className }: { products: ProductCardData[]; storeSlug: string; priorityCount?: number; className?: string }) {
  return (
    <ul className={cn("ws-pgrid", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} storeSlug={storeSlug} priority={i < priorityCount} index={i} />
        </li>
      ))}
    </ul>
  );
}
