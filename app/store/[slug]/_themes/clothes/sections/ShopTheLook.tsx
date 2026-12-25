import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { BannerData, ProductCardData } from "../../types";
import { BannerImage } from "../../shared/banner";
import QuickAdd from "../product/QuickAdd";
import { sizeQuickFits } from "../lib/clothes";
import SizeQuick from "../product/SizeQuick";
import { Band, Kicker, PlateImage, Price, Wrap, delay, num, num2 } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** «اشتري اللوك» (home section `showShopTheLook`, this theme only): one of the
 *  store's own campaign photos big on the start, and beside it a numbered list
 *  of real in-stock pieces to wear with it — each added from its row (by size
 *  when that's its one choice) — with what the whole look costs. The photo is
 *  the second banner (the first already leads the page), else the first.
 *  Nothing is drawn on the photo: the pieces are a suggestion, not a claim
 *  about what's in the picture. Fewer than 2 pieces or no banner → nothing. */
export default function ShopTheLook({ banner, pieces, storeSlug, title }: { banner: BannerData | null; pieces: ProductCardData[]; storeSlug: string; title?: string }) {
  const list = pieces.filter((p) => p.stock > 0).slice(0, 4);
  if (!banner || list.length < 2) return null;
  const total = list.reduce((s, p) => s + p.price, 0);
  return (
    <Band className="cl-section cl-look-band">
      <Wrap className="cl-stl">
        <div className="cl-stl-media cl-reveal">
          <BannerImage banner={banner} sizes="(max-width: 1024px) 100vw, 55vw" className="cl-zoom object-cover" />
          <span className="cl-stl-badge">{st("اللوك ده من {0} قطع", num(list.length))}</span>
        </div>
        <div className="cl-stl-side">
          <Kicker className="cl-reveal">{st("اشتري اللوك")}</Kicker>
          <h2 className="cl-h2 cl-reveal mt-2 text-balance" style={delay(1)}>
            {title || banner.title || st("اللوك كامل في مكان واحد")}
          </h2>
          <ol className="cl-stl-list">
            {list.map((p, i) => (
              <li key={p.id} className="cl-stl-row cl-reveal" style={delay(2 + i)}>
                <span aria-hidden className="cl-stl-n">
                  {num2(i + 1)}
                </span>
                <Link href={buildStoreUrl(storeSlug, `/products/${p.slug}`)} className="cl-stl-thumb">
                  <PlateImage src={p.image} sizes="88px" alt={p.name} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={buildStoreUrl(storeSlug, `/products/${p.slug}`)} className="cl-stl-name">
                    {p.name}
                  </Link>
                  <Price price={p.price} compareAt={p.compareAtPrice} size="sm" save={false} />
                  {sizeQuickFits(p) ? <SizeQuick storeSlug={storeSlug} product={p} className="cl-stl-sizes" /> : <QuickAdd storeSlug={storeSlug} product={p} className="cl-stl-add" />}
                </div>
              </li>
            ))}
          </ol>
          <p className="cl-stl-total cl-reveal">
            <span>{st("اللوك كامل")}</span>
            <strong className="cl-num">{formatPrice(total)}</strong>
          </p>
        </div>
      </Wrap>
    </Band>
  );
}
