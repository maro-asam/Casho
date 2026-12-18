import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { HeroStyle } from "@/types/store-theme.types";
import type { BannerData, ProductCardData } from "../../types";
import { BannerLink } from "../../shared/banner";
import { PlateImage, Rule, Wrap, btn, delay } from "../ui";
import { PosterImage, SplitHero } from "./HeroSlides";
import Showroom from "./Showroom";
import { st } from "@/lib/i18n/storefront";

type Store = { name: string; slug: string; description: string | null };

const firstLine = (s: string | null | undefined) => s?.split(/[.\n]/)[0]?.trim() || "";

/** Studio hero "compact": the store's name over its banners side by side —
 *  each one whole, its title and button under it. */
function BannerRow({ banners, store }: { banners: BannerData[]; store: Store }) {
  const line = firstLine(store.description);
  const list = banners.slice(0, 3);
  return (
    <section className="bt-row-hero">
      <Wrap className="bt-row-hero-head">
        <h1 className="bt-masthead bt-rise">{store.name}</h1>
        <Rule className="bt-hero-rule bt-rise mx-auto" style={delay(1)} />
        {line && (
          <p className="bt-lead bt-rise mx-auto max-w-xl text-balance" style={delay(2)}>
            {line}
          </p>
        )}
      </Wrap>
      <Wrap>
        <ul className="bt-row-hero-grid" data-n={list.length}>
          {list.map((b, i) => (
            <li key={b.id} className="bt-rise min-w-0" style={delay(2 + i)}>
              <BannerLink banner={b} storeSlug={store.slug} className="bt-row-card group" aria-label={b.title}>
                <span className="bt-row-card-art">
                  <PosterImage banner={b} eager={i === 0} className="bt-zoom" />
                </span>
                <span className="bt-row-card-copy">
                  <span className="bt-h3 block text-balance">{b.title}</span>
                  {b.subtitle && <span className="mt-1 line-clamp-2 block text-sm text-(--bt-ink-2)">{b.subtitle}</span>}
                  {b.link && (
                    <span className="bt-link mt-2 text-sm">
                      <span className="bt-underline">{b.cta}</span>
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

/** No banners yet (or Studio → minimal): the store's name and line beside a
 *  window of its own pieces on soft plates, and the two ways in. */
function Welcome({ store, products }: { store: Store; products: ProductCardData[] }) {
  const pieces = products.filter((p) => p.image && !p.image.includes("product-placeholder")).slice(0, 4);
  const line = firstLine(store.description) || st("منتجات مختارة بعناية، وتوصيل لحد باب البيت.");
  return (
    <section className="bt-welcome">
      <Wrap className="bt-welcome-grid" data-n={pieces.length}>
        <div className="bt-welcome-copy">
          <h1 className="bt-display bt-rise text-balance">{store.name}</h1>
          <Rule className="bt-hero-rule bt-rise" style={delay(1)} />
          <p className="bt-lead bt-rise mt-4 max-w-md text-balance" style={delay(2)}>
            {line}
          </p>
          <div className="bt-hero-ctas bt-rise" style={delay(3)}>
            <Link href={buildStoreUrl(store.slug, "/products")} className={btn({ size: "lg" })}>
              {st("تسوق الآن")}
            </Link>
            <Link href={buildStoreUrl(store.slug, "/categories")} className={btn({ variant: "outline", size: "lg" })}>
              {st("تصفّح الأقسام")}
            </Link>
          </div>
        </div>

        {pieces.length > 0 && (
          <ul className="bt-window bt-rise" style={delay(2)} data-n={pieces.length}>
            {pieces.map((p, i) => (
              <li key={p.id} style={{ "--i": i } as React.CSSProperties}>
                <Link href={buildStoreUrl(store.slug, `/products/${p.slug}`)} className="bt-window-pane group" aria-label={p.name}>
                  <PlateImage src={p.image} sizes="(max-width: 768px) 45vw, 18rem" priority={i < 2} className="bt-zoom" />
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
 *  fullscreen — the showroom: each banner a whole room on the full screen, real pieces as price tags (theme default)
 *  split      — the banner's words beside its picture, kept whole (for designed banners)
 *  compact    — the store's name over its banners side by side
 *  minimal    — the store's name beside a window of its own pieces
 *  Without banners every style shows the welcome. */
export default function Hero({ style, store, banners, products }: { style: HeroStyle; store: Store; banners: BannerData[]; products: ProductCardData[] }) {
  if (style === "minimal" || banners.length === 0) return <Welcome store={store} products={products} />;
  if (style === "compact") return <BannerRow banners={banners} store={store} />;
  if (style === "split") return <SplitHero banners={banners.slice(0, 5)} storeSlug={store.slug} />;
  return <Showroom banners={banners.slice(0, 6)} storeSlug={store.slug} storeName={store.name} pieces={products} />;
}
