import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { HeroStyle } from "@/types/store-theme.types";
import type { BannerData, ProductCardData } from "../../types";
import { BannerLink } from "../../shared/banner";
import { Kicker, PlateImage, Rule, Wrap, btn, delay } from "../ui";
import { PosterImage, SplitHero } from "./HeroSlides";
import Notebook, { Rings } from "./Notebook";
import { st } from "@/lib/i18n/storefront";

type Store = { name: string; slug: string; description: string | null };

const firstLine = (s: string | null | undefined) => s?.split(/[.\n]/)[0]?.trim() || "";

/** Studio hero "compact": the store's name over its banners side by side —
 *  each one whole, its title and button under it. */
function BannerRow({ banners, store }: { banners: BannerData[]; store: Store }) {
  const line = firstLine(store.description);
  const list = banners.slice(0, 3);
  return (
    <section className="wq-row-hero">
      <Wrap className="wq-row-hero-head">
        <h1 className="wq-masthead wq-rise">{store.name}</h1>
        <Rule className="wq-hero-rule wq-rise mx-auto" style={delay(1)} />
        {line && (
          <p className="wq-lead wq-rise mx-auto max-w-xl text-balance" style={delay(2)}>
            {line}
          </p>
        )}
      </Wrap>
      <Wrap>
        <ul className="wq-row-hero-grid" data-n={list.length}>
          {list.map((b, i) => (
            <li key={b.id} className="wq-rise min-w-0" style={delay(2 + i)}>
              <BannerLink banner={b} storeSlug={store.slug} className="wq-row-card group" aria-label={b.title}>
                <span className="wq-row-card-art">
                  <PosterImage banner={b} eager={i === 0} className="wq-zoom" />
                </span>
                <span className="wq-row-card-copy">
                  <span className="wq-h3 block text-balance">{b.title}</span>
                  {b.subtitle && <span className="mt-1 line-clamp-2 block text-sm text-(--wq-ink-2)">{b.subtitle}</span>}
                  {b.link && (
                    <span className="wq-link mt-2 text-sm">
                      <span className="wq-underline">{b.cta}</span>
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

/** No banners yet (or Studio → minimal): the notebook again — the store's
 *  name and line on the ruled page, and up to three of its own products
 *  taped on the other page as photos, each one a link. */
function Welcome({ store, products }: { store: Store; products: ProductCardData[] }) {
  const pieces = products.filter((p) => p.image && !p.image.includes("product-placeholder")).slice(0, 3);
  const line = firstLine(store.description) || st("منتجات مختارة بعناية، وتوصيل لحد باب البيت.");
  return (
    <section className="wq-nb" data-welcome>
      <Wrap>
        <div className="wq-nb-book wq-rise" data-n={pieces.length}>
          <div className="wq-nb-page wq-nb-page--words">
            <div className="wq-nb-words">
              <Kicker className="wq-rise">{st("أهلاً بيك")}</Kicker>
              <h1 className="wq-hero-title wq-rise text-balance" style={delay(1)}>
                {store.name}
              </h1>
              <Rule className="wq-hero-rule wq-rise" style={delay(1)} />
              <p className="wq-lead wq-rise text-balance" style={delay(2)}>
                {line}
              </p>
              <div className="wq-hero-ctas wq-rise" style={delay(3)}>
                <Link href={buildStoreUrl(store.slug, "/products")} className={btn({ size: "lg" })}>
                  {st("تسوق الآن")}
                </Link>
                <Link href={buildStoreUrl(store.slug, "/categories")} className={btn({ variant: "outline", size: "lg" })}>
                  {st("تصفّح الأقسام")}
                </Link>
              </div>
            </div>
          </div>
          {pieces.length > 0 && (
            <>
              <Rings />
              <div className="wq-nb-page wq-nb-page--art">
                <ul className="wq-polaroids" data-n={pieces.length}>
                  {pieces.map((p, i) => (
                    <li key={p.id} className="wq-rise" style={delay(2 + i)}>
                      <Link href={buildStoreUrl(store.slug, `/products/${p.slug}`)} className="wq-polaroid group" aria-label={p.name}>
                        <span aria-hidden className="wq-tape" />
                        <span className="wq-polaroid-media">
                          <PlateImage src={p.image} sizes="(max-width: 768px) 40vw, 14rem" priority={i < 2} className="wq-zoom" />
                        </span>
                        <span className="wq-polaroid-name">{p.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </Wrap>
    </section>
  );
}

/** Studio "hero" setting:
 *  fullscreen — the open notebook: the banner taped whole on one page, its words on the ruled one (theme default)
 *  split      — the banner's words beside its picture, kept whole
 *  compact    — the store's name over its banners side by side
 *  minimal    — the notebook with the store's name and its own products taped in
 *  Without banners every style shows the welcome. */
export default function Hero({ style, store, banners, products }: { style: HeroStyle; store: Store; banners: BannerData[]; products: ProductCardData[] }) {
  if (style === "minimal" || banners.length === 0) return <Welcome store={store} products={products} />;
  if (style === "compact") return <BannerRow banners={banners} store={store} />;
  if (style === "split") return <SplitHero banners={banners.slice(0, 5)} storeSlug={store.slug} />;
  return <Notebook banners={banners.slice(0, 6)} storeSlug={store.slug} storeName={store.name} />;
}
