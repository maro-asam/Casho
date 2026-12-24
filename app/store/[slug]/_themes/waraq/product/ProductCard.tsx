import Image from "next/image";
import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../../types";
import { PlateImage, Price, Rating, Swatches, delay, saveBadge } from "../ui";
import { readBookFacts } from "@/lib/products/books";
import QuickAdd from "./QuickAdd";
import WishButton from "./WishButton";
import { st } from "@/lib/i18n/storefront";

/** Status from real data only: sold out, a real discount, or new. */
export function CardTag({ product, className }: { product: Pick<ProductCardData, "stock" | "price" | "compareAtPrice" | "isNew">; className?: string }) {
  if (product.stock <= 0)
    return (
      <span className={cn("wq-flag", className)} data-tone="out">
        {st("نفدت")}
      </span>
    );
  const off = saveBadge(product.price, product.compareAtPrice);
  if (off)
    return (
      <span className={cn("wq-flag", className)} data-tone="sale">
        {off}
      </span>
    );
  if (product.isNew)
    return (
      <span className={cn("wq-flag", className)} data-tone="new">
        {st("جديد")}
      </span>
    );
  return null;
}

/** Casho Waraq's card is an index card: white paper with a red rule along
 *  its top and faint blue lines under the words. The product on a plate (the
 *  second photo on hover), one tag from real data — sold out, the real
 *  discount or new — and the heart; under it the name, the price with the
 *  old one struck, and a clear "أضف للسلة" (a product with sizes or colors
 *  says "اختار" and opens its quick view).
 *
 *  A book (an author, a publisher or an ISBN in its details) is drawn as a
 *  book: a 2:3 cover with a spine shadow and page edges, and "تأليف …" under
 *  its name — unless the merchant turned the book look off (Studio
 *  `layout.books` → `[data-books="off"]`, CSS only). Its look follows the
 *  Studio "product card" setting through `[data-card]` on the store root;
 *  the ratio and columns follow too. */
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
  const book = readBookFacts(product.attributes);

  return (
    <article className={cn("wq-card wq-reveal group", className)} style={delay(Math.min(index, 5))} data-soldout={soldOut || undefined} data-book={book.isBook || undefined}>
      <div className="wq-card-media" style={{ aspectRatio: "var(--store-img-ratio, 1 / 1)" }}>
        {book.isBook && <span aria-hidden className="wq-spine" />}
        <PlateImage src={product.image} priority={priority} sizes={sizes} className={cn("wq-card-img", product.hoverImage && "has-swap")} />
        {product.hoverImage && <Image src={product.hoverImage} alt="" fill sizes={sizes} loading="lazy" className="wq-card-img2 object-cover" />}
        <CardTag product={product} className="wq-card-flag" />
        <WishButton storeSlug={storeSlug} productId={product.id} name={product.name} className="wq-card-wish" />
      </div>

      <div className="wq-card-body">
        {product.categoryName && <p className="wq-card-kicker">{product.categoryName}</p>}
        <h3 className="wq-card-title">
          <Link href={href} title={product.name} className="wq-cover-link">
            {product.name}
          </Link>
        </h3>
        {book.author && <p className="wq-card-author wq-bookonly">{st("تأليف {0}", book.author)}</p>}
        {product.rating && <Rating value={product.rating.average} count={product.rating.count} className="wq-card-rating" />}
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" save={false} className="wq-card-price" />
        {product.colors.length > 1 && <Swatches colors={product.colors} className="wq-card-swatches" />}
      </div>

      <QuickAdd storeSlug={storeSlug} product={product} className="wq-card-add" />
    </article>
  );
}

/** Product grid (2 → 3 → the merchant's columns). */
export function ProductGrid({ products, storeSlug, priorityCount = 0, className }: { products: ProductCardData[]; storeSlug: string; priorityCount?: number; className?: string }) {
  return (
    <ul className={cn("wq-pgrid", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} storeSlug={storeSlug} priority={i < priorityCount} index={i} />
        </li>
      ))}
    </ul>
  );
}
