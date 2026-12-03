import type { ReactNode } from "react";

import type { ProductCardData } from "../../types";
import ProductCard from "../product/ProductCard";
import Rail from "../product/Rail";
import { Band, Kicker, Sea, Wave, Wrap, delay, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

const SHELF_SIZES = "(max-width: 768px) 46vw, (max-width: 1280px) 24vw, 19rem";

/** A rack of regular cards that slides sideways, the title on the start and
 *  "عرض الكل" on the end. */
export function ShelfRow({ products, storeSlug, title, kicker, href, tone = "page" }: { products: ProductCardData[]; storeSlug: string; title: string; kicker?: string; href?: string; tone?: "page" | "alt" }) {
  return (
    <Band tone={tone} className="mw-section">
      <Rail label={title} title={title} kicker={kicker} href={href} listClassName="mw-shelf--cards">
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

/** Limited-time pieces out in the deep sea — the ink band between two
 *  seas: the merchant's own timer, real discounts and, when nearly gone,
 *  the real pieces left. A row that slides on phones, a grid on a wide
 *  screen. */
export function DealsBand({ products, storeSlug, title, lowStock, timer }: { products: ProductCardData[]; storeSlug: string; title: string; lowStock?: boolean; timer?: ReactNode }) {
  const list = products.slice(0, 8);
  return (
    <div className="mw-deep">
      <Sea flip />
      <Band tone="ink" aria-label={title} className="mw-section mw-deals">
      <Wrap className="mw-deals-head">
        <div>
          <Kicker className="mw-reveal">{st("لفترة محدودة")}</Kicker>
          <h2 className="mw-h1 mw-reveal mt-2 max-w-[22ch] text-balance" style={delay(1)}>
            {title}
          </h2>
          <Wave className="mw-head-wave mw-reveal" style={delay(1)} />
        </div>
        {timer && (
          <div className="mw-reveal" style={delay(2)}>
            {timer}
          </div>
        )}
      </Wrap>
      <Rail label={title} className="mt-10" listClassName="mw-shelf--cards mw-shelf--grid">
        {list.map((p, i) => (
          <li key={p.id} className="min-w-0">
            <ProductCard product={p} storeSlug={storeSlug} index={i} sizes={SHELF_SIZES} />
            {lowStock && p.stock > 0 && p.stock <= 5 && <p className="mw-left mt-2 text-xs">{st("باقي {0} بس", num(p.stock))}</p>}
          </li>
        ))}
      </Rail>
      </Band>
      <Sea />
    </div>
  );
}
