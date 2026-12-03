import type { ReactNode } from "react";

import type { ProductCardData } from "../../types";
import ProductCard from "../product/ProductCard";
import Rail from "../product/Rail";
import { Band, Kicker, Wave, Wrap, delay, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

const SHELF_SIZES = "(max-width: 768px) 46vw, (max-width: 1280px) 24vw, 19rem";

/** A rack of regular cards that slides sideways, the title on the start and
 *  "عرض الكل" on the end. */
export function ShelfRow({ products, storeSlug, title, kicker, href, tone = "page" }: { products: ProductCardData[]; storeSlug: string; title: string; kicker?: string; href?: string; tone?: "page" | "alt" }) {
  return (
    <Band tone={tone} className="ns-section">
      <Rail label={title} title={title} kicker={kicker} href={href} listClassName="ns-shelf--cards">
        {products.map((p, i) => (
          <li key={p.id} className="min-w-0">
            <ProductCard product={p} storeSlug={storeSlug} index={i} sizes={SHELF_SIZES} />
          </li>
        ))}
      </Rail>
    </Band>
  );
}

/** Best sellers, the order coming from real sales. */
export function BestSellers({ products, storeSlug, title, max = 8, href }: { products: ProductCardData[]; storeSlug: string; title: string; max?: number; href: string }) {
  return <ShelfRow products={products.slice(0, max)} storeSlug={storeSlug} title={title} href={href} />;
}

/** Limited-time pieces on the ink band: the merchant's own timer, real
 *  discounts and, when nearly gone, the real pieces left. A row that slides
 *  on phones, a plain grid on a wide screen. */
export function DealsBand({ products, storeSlug, title, lowStock, timer }: { products: ProductCardData[]; storeSlug: string; title: string; lowStock?: boolean; timer?: ReactNode }) {
  const list = products.slice(0, 8);
  return (
    <Band tone="ink" aria-label={title} className="ns-section ns-deals">
      <Wrap className="ns-deals-head">
        <div>
          <Kicker className="ns-reveal">{st("لفترة محدودة")}</Kicker>
          <h2 className="ns-h1 ns-reveal mt-2 max-w-[22ch] text-balance" style={delay(1)}>
            {title}
          </h2>
          <Wave className="ns-head-wave ns-reveal" style={delay(1)} />
        </div>
        {timer && (
          <div className="ns-reveal" style={delay(2)}>
            {timer}
          </div>
        )}
      </Wrap>
      <Rail label={title} className="mt-10" listClassName="ns-shelf--cards ns-shelf--grid">
        {list.map((p, i) => (
          <li key={p.id} className="min-w-0">
            <ProductCard product={p} storeSlug={storeSlug} index={i} sizes={SHELF_SIZES} />
            {lowStock && p.stock > 0 && p.stock <= 5 && <p className="ns-left mt-2 text-xs">{st("باقي {0} بس", num(p.stock))}</p>}
          </li>
        ))}
      </Rail>
    </Band>
  );
}
