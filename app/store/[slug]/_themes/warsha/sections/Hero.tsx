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
    <section className="ws-split" data-under data-n={pair.length}>
      {pair.map((b, i) => (
        <div key={b.id} className="ws-split-half group">
          <BannerImage banner={b} sizes={pair.length > 1 ? "(max-width: 768px) 100vw, 50vw" : "100vw"} priority className="ws-zoom object-cover" />
          <span aria-hidden className="ws-shade ws-shade--flat" />
          <div className="ws-split-copy">
            {i === 0 ? <h1 className="ws-h1 ws-rise text-balance">{b.title}</h1> : <h2 className="ws-h1 ws-rise text-balance">{b.title}</h2>}
            {b.subtitle && (
              <p className="ws-split-sub ws-rise text-balance" style={delay(1)}>
                {b.subtitle}
              </p>
            )}
            <div className="ws-rise mt-6" style={delay(2)}>
              {b.link ? (
                <BannerLink banner={b} storeSlug={store.slug} className={btn({ variant: "light", size: "sm" })}>
                  {b.cta}
                </BannerLink>
              ) : (
                <Link href={buildStoreUrl(store.slug, "/products")} className={btn({ variant: "light", size: "sm" })}>
                  {st("تسوّق المنتجات")}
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
    <section className="ws-lookbook">
      <Wrap className="ws-lookbook-head">
        <h1 className="ws-masthead ws-rise">{store.name}</h1>
        {line && (
          <p className="ws-lead ws-rise max-w-xl text-balance" style={delay(1)}>
            {line}
          </p>
        )}
      </Wrap>
      <Wrap>
        <ul className="ws-lookbook-grid" data-n={list.length}>
          {list.map((b, i) => (
            <li key={b.id} className="ws-rise min-w-0" style={delay(2 + i)}>
              <BannerLink banner={b} storeSlug={store.slug} className="group block" aria-label={b.title}>
                <span className="ws-lookbook-media">
                  <BannerImage banner={b} sizes="(max-width: 768px) 100vw, 33vw" priority={i === 0} className="ws-zoom object-cover" />
                </span>
                <span className="mt-4 block">
                  <span className="ws-h4 block text-balance">{b.title}</span>
                  {b.subtitle && <span className="mt-1 line-clamp-2 block text-sm text-(--ws-ink-2)">{b.subtitle}</span>}
                  {b.link && (
                    <span className="ws-link mt-3 text-sm">
                      <span className="ws-underline">{b.cta}</span>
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
  const line = firstLine(store.description) || st("كل اللي محتاجه في مكان واحد.");
  return (
    <section className="ws-rack">
      <Wrap className="ws-rack-grid" data-n={rack.length}>
        <div className="ws-rack-copy">
          <Kicker className="ws-rise">{st("وصل حديثًا")}</Kicker>
          <h1 className="ws-display ws-rise mt-3 text-balance" style={delay(1)}>
            {store.name}
          </h1>
          <p className="ws-lead ws-rise mt-5 max-w-md text-balance" style={delay(2)}>
            {line}
          </p>
          <div className="ws-hero-ctas ws-rise" style={delay(3)}>
            <Link href={buildStoreUrl(store.slug, "/products")} className={btn()}>
              {st("تسوّق كل المنتجات")}
            </Link>
            <Link href={buildStoreUrl(store.slug, "/categories")} className={btn({ variant: "outline" })}>
              {st("الأقسام")}
            </Link>
          </div>
        </div>
        {rack.length > 0 && (
          <ul className="ws-rack-row">
            {rack.map((p, i) => (
              <li key={p.id} className="ws-rise min-w-0" style={delay(3 + i)}>
                <Link href={buildStoreUrl(store.slug, `/products/${p.slug}`)} className="group block">
                  <span className="ws-plate ws-rack-plate">
                    <PlateImage src={p.image} sizes="(max-width: 768px) 33vw, 18rem" priority className="ws-zoom" />
                  </span>
                  <span className="mt-3 line-clamp-1 block text-sm text-(--ws-ink)">{p.name}</span>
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
 *  fullscreen — the slideshow, with the finder plate riding over its bottom (theme default)
 *  split      — two campaign halves side by side
 *  compact    — the lookbook strip: the store's name over three captioned frames
 *  minimal    — the rack: the store's name on a stone panel with three pieces
 *  Without banners every style shows the rack. */
export default function Hero({ style, store, banners, products }: { style: HeroStyle; store: Store; banners: BannerData[]; products: ProductCardData[] }) {
  if (style === "minimal" || banners.length === 0) return <Rack store={store} products={products} />;
  if (style === "compact") return <Lookbook banners={banners} store={store} />;
  if (style === "split") return <SplitCampaign banners={banners} store={store} />;
  return <HeroSlides banners={banners.slice(0, 5)} storeSlug={store.slug} />;
}
