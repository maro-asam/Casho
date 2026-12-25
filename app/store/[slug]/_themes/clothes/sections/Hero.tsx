import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { HeroStyle } from "@/types/store-theme.types";
import type { BannerData, ProductCardData } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { Kicker, PlateImage, Price, Wrap, btn, delay } from "../ui";
import HeroSlides from "./HeroSlides";
import { st } from "@/lib/i18n/storefront";

type Store = { name: string; slug: string; description: string | null };

const firstLine = (s: string | null | undefined) => s?.split(/[.\n]/)[0]?.trim() || "";

/** Two campaign halves side by side, each with its title centered over the
 *  photo and a light pill under it; one banner fills the width. */
function SplitCampaign({ banners, store }: { banners: BannerData[]; store: Store }) {
  const pair = banners.slice(0, 2);
  return (
    <section className="cl-split" data-under data-n={pair.length}>
      {pair.map((b, i) => (
        <div key={b.id} className="cl-split-half group">
          <BannerImage banner={b} sizes={pair.length > 1 ? "(max-width: 768px) 100vw, 50vw" : "100vw"} priority className="cl-zoom object-cover" />
          <span aria-hidden className="cl-shade cl-shade--flat" />
          <div className="cl-split-copy">
            {i === 0 ? <h1 className="cl-h1 cl-rise text-balance">{b.title}</h1> : <h2 className="cl-h1 cl-rise text-balance">{b.title}</h2>}
            {b.subtitle && (
              <p className="cl-split-sub cl-rise text-balance" style={delay(1)}>
                {b.subtitle}
              </p>
            )}
            <div className="cl-rise mt-6" style={delay(2)}>
              {b.link ? (
                <BannerLink banner={b} storeSlug={store.slug} className={btn({ variant: "light", size: "sm" })}>
                  {b.cta}
                </BannerLink>
              ) : (
                <Link href={buildStoreUrl(store.slug, "/products")} className={btn({ variant: "light", size: "sm" })}>
                  {st("تسوّق الكوليكشن")}
                </Link>
              )}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

/** The lookbook strip: the store's name over three campaign frames with their
 *  captions under them. */
function Lookbook({ banners, store }: { banners: BannerData[]; store: Store }) {
  const line = firstLine(store.description);
  const list = banners.slice(0, 3);
  return (
    <section className="cl-lookbook">
      <Wrap className="cl-lookbook-head">
        <h1 className="cl-masthead cl-rise">{store.name}</h1>
        {line && (
          <p className="cl-lead cl-rise max-w-xl text-balance" style={delay(1)}>
            {line}
          </p>
        )}
      </Wrap>
      <Wrap>
        <ul className="cl-lookbook-grid" data-n={list.length}>
          {list.map((b, i) => (
            <li key={b.id} className="cl-rise min-w-0" style={delay(2 + i)}>
              <BannerLink banner={b} storeSlug={store.slug} className="group block" aria-label={b.title}>
                <span className="cl-lookbook-media">
                  <BannerImage banner={b} sizes="(max-width: 768px) 100vw, 33vw" priority={i === 0} className="cl-zoom object-cover" />
                </span>
                <span className="mt-4 block">
                  <span className="cl-h4 block text-balance">{b.title}</span>
                  {b.subtitle && <span className="mt-1 line-clamp-2 block text-sm text-(--cl-ink-2)">{b.subtitle}</span>}
                  {b.link && (
                    <span className="cl-link mt-3 text-sm">
                      <span className="cl-underline">{b.cta}</span>
                    </span>
                  )}
                </span>
              </BannerLink>
            </li>
          ))}
        </ul>
      </Wrap>
    </section>
  );
}

/** No banners yet (or Studio → minimal): the store's name and line on a stone
 *  panel, then three pieces from the rack. */
function Rack({ store, products }: { store: Store; products: ProductCardData[] }) {
  const rack = products.slice(0, 3);
  const line = firstLine(store.description) || st("قطع مختارة لكل يوم ولكل مناسبة.");
  return (
    <section className="cl-rack">
      <Wrap className="cl-rack-grid" data-n={rack.length}>
        <div className="cl-rack-copy">
          <Kicker className="cl-rise">{st("الكوليكشن الجديد")}</Kicker>
          <h1 className="cl-display cl-rise mt-3 text-balance" style={delay(1)}>
            {store.name}
          </h1>
          <p className="cl-lead cl-rise mt-5 max-w-md text-balance" style={delay(2)}>
            {line}
          </p>
          <div className="cl-hero-ctas cl-rise" style={delay(3)}>
            <Link href={buildStoreUrl(store.slug, "/products")} className={btn()}>
              {st("تسوّق كل القطع")}
            </Link>
            <Link href={buildStoreUrl(store.slug, "/categories")} className={btn({ variant: "outline" })}>
              {st("المجموعات")}
            </Link>
          </div>
        </div>
        {rack.length > 0 && (
          <ul className="cl-rack-row">
            {rack.map((p, i) => (
              <li key={p.id} className="cl-rise min-w-0" style={delay(3 + i)}>
                <Link href={buildStoreUrl(store.slug, `/products/${p.slug}`)} className="group block">
                  <span className="cl-plate cl-rack-plate">
                    <PlateImage src={p.image} sizes="(max-width: 768px) 33vw, 18rem" priority className="cl-zoom" />
                  </span>
                  <span className="mt-3 line-clamp-1 block text-sm text-(--cl-ink)">{p.name}</span>
                  <Price price={p.price} compareAt={p.compareAtPrice} size="sm" save={false} className="max-sm:hidden" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Wrap>
    </section>
  );
}

/** Studio "hero" setting:
 *  fullscreen — the campaign: banners fill the screen under a clear header, the season's pieces on the end (theme default)
 *  split      — two campaign halves side by side
 *  compact    — the lookbook strip: the store's name over three captioned frames
 *  minimal    — the rack: the store's name on a stone panel with three pieces
 *  Without banners every style shows the rack. */
export default function Hero({ style, store, banners, products }: { style: HeroStyle; store: Store; banners: BannerData[]; products: ProductCardData[] }) {
  if (style === "minimal" || banners.length === 0) return <Rack store={store} products={products} />;
  if (style === "compact") return <Lookbook banners={banners} store={store} />;
  if (style === "split") return <SplitCampaign banners={banners} store={store} />;
  return <HeroSlides banners={banners.slice(0, 5)} storeSlug={store.slug} pieces={products} />;
}
