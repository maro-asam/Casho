import Image from "next/image";
import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "../../types";
import { readService, type ServiceProfile } from "../lib/service";
import { DimBadge, FileChips, Handles, PlateImage, Price, Rating, ServiceFacts, delay, discountPercent, num } from "../ui";
import QuickAdd from "./QuickAdd";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** The service profile of a card (cheap — pure parsing of its own details). */
export function cardService(p: Pick<ProductCardData, "attributes">): ServiceProfile {
  return readService(p.attributes);
}

/** Corner tags from real data only: sold out, a real saving, or new. */
export function CardTag({ product, className }: { product: Pick<ProductCardData, "stock" | "price" | "compareAtPrice" | "isNew">; className?: string }) {
  const off = discountPercent(product.price, product.compareAtPrice);
  if (product.stock <= 0)
    return (
      <span className={cn("ms-tag", className)} data-tone="out">
        {st("خلص")}
      </span>
    );
  if (off > 0)
    return (
      <span className={cn("ms-tag", className)} data-tone="sale">
        {st("خصم {0}٪", num(off))}
      </span>
    );
  if (product.isNew)
    return (
      <span className={cn("ms-tag", className)} data-tone="new">
        {st("جديد")}
      </span>
    );
  return null;
}

/** Casho Marsam's card is a frame on the canvas: its name above it as a
 *  design tool prints it, the work filling the frame, and on hover the
 *  selection box with its handles and the dimension badge — here the price.
 *  Under it, the name and what the merchant's details say (delivery and
 *  revisions for a service, file types for a download, or the rating). The
 *  look follows the Studio "product card" setting through `[data-card]`. */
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
  index?: number;
  sizes?: string;
  className?: string;
}) {
  const href = buildStoreUrl(storeSlug, `/products/${product.slug}`);
  const soldOut = product.stock <= 0;
  const service = cardService(product);
  const label = product.categoryName || product.brand;

  return (
    <article className={cn("ms-card ms-reveal group", className)} style={delay(Math.min(index, 5))} data-soldout={soldOut || undefined} data-service={service.isService || undefined}>
      {label && (
        <p className="ms-card-frame" aria-hidden>
          <span className="ms-card-hash">#</span>
          <span className="truncate">{label}</span>
        </p>
      )}
      <div className="ms-card-media" style={{ aspectRatio: "var(--store-img-ratio, 1 / 1)" }}>
        <PlateImage src={product.image} priority={priority} sizes={sizes} className={cn("ms-card-img", product.hoverImage && "has-swap")} />
        {product.hoverImage && <Image src={product.hoverImage} alt="" fill sizes={sizes} loading="lazy" className="ms-card-img2 object-cover" />}
        <Handles className="ms-card-sel" />
        <CardTag product={product} className="ms-card-tag" />
        <QuickAdd storeSlug={storeSlug} product={product} service={service.isService} className="ms-card-quick" />
        <DimBadge className="ms-card-dim">
          {formatPrice(product.price)}
        </DimBadge>
      </div>

      <div className="ms-card-body">
        <h3 className="ms-card-title">
          <Link href={href} title={product.name} className="ms-cover-link">
            {product.name}
          </Link>
        </h3>
        <div className="ms-card-meta">
          {service.isService ? (
            <ServiceFacts profile={service} className="ms-card-facts" />
          ) : service.formats.length > 0 ? (
            <FileChips formats={service.formats} max={4} className="ms-card-files" />
          ) : product.rating ? (
            <Rating value={product.rating.average} count={product.rating.count} />
          ) : product.isDigital ? (
            <span className="ms-card-digital">{st("تحميل فوري بعد الدفع")}</span>
          ) : null}
        </div>
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" className="ms-card-price" />
      </div>
    </article>
  );
}

/** Product grid (2 → 3 → the merchant's columns). */
export function ProductGrid({ products, storeSlug, priorityCount = 0, className }: { products: ProductCardData[]; storeSlug: string; priorityCount?: number; className?: string }) {
  return (
    <ul className={cn("ms-pgrid", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} storeSlug={storeSlug} priority={i < priorityCount} index={i} />
        </li>
      ))}
    </ul>
  );
}
