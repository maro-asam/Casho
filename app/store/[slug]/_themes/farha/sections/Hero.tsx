import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { HeroStyle } from "@/types/store-theme.types";
import type { BannerData, ProductCardData } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { Bow, Hand, PlateImage, Ribbon, Wrap, btn, delay } from "../ui";
import { GiftBoxHero, RibbonHero } from "./HeroSlides";
import { st } from "@/lib/i18n/storefront";

type Store = { name: string; slug: string; description: string | null };

const firstLine = (s: string | null | undefined) => s?.split(/[.\n]/)[0]?.trim() || "";

/** Studio hero "compact": the store's name over a shelf of wrapped gifts —
 *  each banner a box with its ribbon crossed and a bow, the caption under. */
function WrappedShelf({ banners, store }: { banners: BannerData[]; store: Store }) {
  const line = firstLine(store.description);
  const list = banners.slice(0, 3);
  return (
    <section className="fr-shelfhero">
      <Wrap className="fr-shelfhero-head">
        <Hand as="p" className="fr-hero-hand fr-rise">
          {st("لكل مناسبة هدية")}
        </Hand>
        <h1 className="fr-masthead fr-rise" style={delay(1)}>
          {store.name}
        </h1>
        {line && (
          <p className="fr-lead fr-rise max-w-xl text-balance" style={delay(2)}>
            {line}
          </p>
        )}
      </Wrap>
      <Wrap>
        <ul className="fr-shelfhero-grid" data-n={list.length}>
          {list.map((b, i) => (
            <li key={b.id} className="fr-rise min-w-0" style={delay(2 + i)}>
              <BannerLink banner={b} storeSlug={store.slug} className="group block" aria-label={b.title}>
                <span className="fr-wrapped">
                  <span className="fr-wrapped-media">
                    <BannerImage banner={b} sizes="(max-width: 768px) 100vw, 33vw" priority={i === 0} className="fr-zoom object-cover" />
                  </span>
                  <Ribbon dir="v" className="fr-wrapped-rv" />
                  <Ribbon dir="h" className="fr-wrapped-rh" />
                  <Bow className="fr-wrapped-bow" />
                </span>
                <span className="mt-5 block text-center">
                  <span className="fr-h3 block text-balance">{b.title}</span>
                  {b.subtitle && <span className="mt-1 line-clamp-2 block text-sm text-(--fr-ink-2)">{b.subtitle}</span>}
                  {b.link && (
                    <span className="fr-link mt-3 text-sm">
                      <span className="fr-underline">{b.cta}</span>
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

/** No banners yet (or Studio → minimal): the store's name beside a gift box
 *  with its lid lifted and the store's own gifts rising out of it. */
function Unwrap({ store, products }: { store: Store; products: ProductCardData[] }) {
  const gifts = products.filter((p) => p.image).slice(0, 3);
  const line = firstLine(store.description) || st("هدايا مختارة بعناية لكل حد بتحبه ولكل مناسبة.");
  return (
    <section className="fr-unwrap">
      <Wrap className="fr-unwrap-grid">
        <div className="fr-unwrap-copy">
          <Hand as="p" className="fr-hero-hand fr-rise">
            {st("لكل مناسبة هدية")}
          </Hand>
          <h1 className="fr-display fr-rise text-balance" style={delay(1)}>
            {store.name}
          </h1>
          <p className="fr-lead fr-rise mt-5 max-w-md text-balance" style={delay(2)}>
            {line}
          </p>
          <div className="fr-hero-ctas fr-rise" style={delay(3)}>
            <Link href={buildStoreUrl(store.slug, "/products")} className={btn({ size: "lg" })}>
              {st("اختار هديتك")}
            </Link>
            <Link href={buildStoreUrl(store.slug, "/categories")} className={btn({ variant: "outline", size: "lg" })}>
              {st("تصفّح الأقسام")}
            </Link>
          </div>
        </div>

        <div className="fr-openbox fr-rise" style={delay(2)} data-n={gifts.length}>
          {gifts.length > 0 && (
            <ul className="fr-openbox-gifts">
              {gifts.map((p, i) => (
                <li key={p.id} style={{ "--i": i } as React.CSSProperties}>
                  <Link href={buildStoreUrl(store.slug, `/products/${p.slug}`)} className="fr-openbox-gift group" aria-label={p.name}>
                    <PlateImage src={p.image} sizes="(max-width: 768px) 30vw, 12rem" priority className="fr-zoom" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <span aria-hidden className="fr-openbox-lid">
            <Ribbon dir="v" className="fr-openbox-lid-ribbon" />
            <Bow className="fr-openbox-bow" />
          </span>
          <span aria-hidden className="fr-openbox-base">
            <Ribbon dir="v" className="fr-openbox-ribbon" />
          </span>
          <span aria-hidden className="fr-confetti">
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} style={{ "--i": i } as React.CSSProperties} />
            ))}
          </span>
        </div>
      </Wrap>
    </section>
  );
}

/** Studio "hero" setting:
 *  split      — the words beside the banner wrapped as a gift box (theme default)
 *  fullscreen — the banner edge to edge, a ribbon down its side, the words on a gift card
 *  compact    — the store's name over a shelf of wrapped banners
 *  minimal    — the store's name beside an open box with its gifts rising out
 *  Without banners every style shows the open box. */
export default function Hero({ style, store, banners, products }: { style: HeroStyle; store: Store; banners: BannerData[]; products: ProductCardData[] }) {
  if (style === "minimal" || banners.length === 0) return <Unwrap store={store} products={products} />;
  if (style === "compact") return <WrappedShelf banners={banners} store={store} />;
  if (style === "fullscreen") return <RibbonHero banners={banners.slice(0, 5)} storeSlug={store.slug} />;
  return <GiftBoxHero banners={banners.slice(0, 5)} storeSlug={store.slug} storeName={store.name} />;
}
