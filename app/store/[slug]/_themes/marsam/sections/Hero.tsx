import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { HeroStyle } from "@/types/store-theme.types";
import type { BannerData, CategoryLink, ProductCardData } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { Cursor, DimBadge, FrameLabel, Handles, PlateImage, Ruler, TextLink, Wrap, btn, delay, num } from "../ui";
import HeroSlides from "./HeroSlides";
import { formatPrice, st } from "@/lib/i18n/storefront";

type Store = { name: string; slug: string; description: string | null };

const firstLine = (s: string | null | undefined) => s?.split(/[.\n]/)[0]?.trim() || "";

/** What the hero says: the main banner's words, or the store's own. */
function copyOf(store: Store, banner?: BannerData) {
  return {
    title: banner?.title || firstLine(store.description) || store.name,
    subtitle: banner ? banner.subtitle : store.description && firstLine(store.description) !== store.description.trim() ? store.description.trim() : null,
  };
}

/** The store's sections as layer chips: "# الهوية البصرية ١٢". */
function LayerChips({ categories, storeSlug }: { categories: CategoryLink[]; storeSlug: string }) {
  const shown = categories.filter((c) => c.productCount > 0).slice(0, 5);
  if (shown.length < 2) return null;
  return (
    <ul className="ms-layerchips ms-rise" style={delay(4)} aria-label={st("الأقسام")}>
      {shown.map((c) => (
        <li key={c.id}>
          <Link href={buildStoreUrl(storeSlug, `/categories/${c.slug}`)} className="ms-layerchip">
            <span aria-hidden>#</span>
            {c.name}
            <small className="ms-num">{num(c.productCount)}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Ctas({ store, banner, light }: { store: Store; banner?: BannerData; light?: boolean }) {
  return (
    <div className="ms-hero-ctas ms-rise" style={delay(3)}>
      {banner?.link ? (
        <BannerLink banner={banner} storeSlug={store.slug} className={btn({ size: "lg", variant: light ? "light" : "solid" })}>
          {banner.cta}
        </BannerLink>
      ) : (
        <Link href={buildStoreUrl(store.slug, "/products")} className={btn({ size: "lg", variant: light ? "light" : "solid" })}>
          {st("تصفّح كل الأعمال")}
        </Link>
      )}
      {banner?.link && <TextLink href={buildStoreUrl(store.slug, "/products")}>{st("كل المنتجات")}</TextLink>}
    </div>
  );
}

/** The canvas: a dotted artboard under a ruler. The headline sits in a
 *  selection box with a collaborator's pointer on it; on the end, the work
 *  as frames on the canvas — the main banner (or a product) selected with its
 *  price badge, two more frames behind it, a pen path drawn across. */
function Canvas({ banners, store, categories, products }: { banners: BannerData[]; store: Store; categories: CategoryLink[]; products: ProductCardData[] }) {
  const [main] = banners;
  const { title, subtitle } = copyOf(store, main);
  const frames = products.filter((p) => p.image && !p.image.includes("product-placeholder")).slice(0, 3);
  const lead = main ? null : frames[0];
  const side = (main ? frames : frames.slice(1)).slice(0, 2);
  return (
    <section className="ms-hero-canvas">
      <Ruler className="ms-hero-ruler" />
      <Wrap className="ms-hero-canvas-grid">
        <div className="ms-hero-copy">
          <FrameLabel className="ms-rise">{store.name}</FrameLabel>
          <div className="ms-hero-sel ms-rise" style={delay(1)}>
            <h1 className="ms-display-xl text-balance">{title}</h1>
            <Handles />
            <Cursor name={store.name} className="ms-hero-cursor" />
          </div>
          {subtitle && (
            <p className="ms-lead ms-rise text-balance" style={delay(2)}>
              {subtitle}
            </p>
          )}
          <Ctas store={store} banner={main} />
          <LayerChips categories={categories} storeSlug={store.slug} />
        </div>

        <div className="ms-hero-art" aria-hidden={!main && !lead ? true : undefined}>
          <svg className="ms-hero-pen" viewBox="0 0 600 520" fill="none" aria-hidden preserveAspectRatio="none">
            <path className="ms-pen-path" d="M-20 430 C 120 300, 210 520, 330 360 S 520 120, 640 200" />
            <path className="ms-pen-handle" d="M120 300 L 330 360 L 520 120" />
            <rect className="ms-pen-anchor" x="324" y="354" width="12" height="12" />
            <circle className="ms-pen-knob" cx="120" cy="300" r="5" />
            <circle className="ms-pen-knob" cx="520" cy="120" r="5" />
          </svg>

          {side.map((p, i) => (
            <Link key={p.id} href={buildStoreUrl(store.slug, `/products/${p.slug}`)} className="ms-hero-frame ms-hero-frame--side" data-i={i} tabIndex={-1}>
              <span className="ms-hero-frame-label">
                <span>#</span>
                <span className="truncate">{p.name}</span>
              </span>
              <span className="ms-hero-frame-img">
                <PlateImage src={p.image} sizes="(max-width: 1024px) 40vw, 16rem" />
              </span>
            </Link>
          ))}

          {main ? (
            <div className="ms-hero-frame ms-hero-frame--main ms-rise" style={delay(2)}>
              <span className="ms-hero-frame-label">
                <span>#</span>
                <span className="truncate">{main.title}</span>
              </span>
              <span className="ms-hero-frame-img">
                <BannerImage banner={main} sizes="(max-width: 1024px) 92vw, 40rem" priority className="object-cover" />
                <Handles />
              </span>
            </div>
          ) : lead ? (
            <Link href={buildStoreUrl(store.slug, `/products/${lead.slug}`)} className="ms-hero-frame ms-hero-frame--main ms-rise" style={delay(2)}>
              <span className="ms-hero-frame-label">
                <span>#</span>
                <span className="truncate">{lead.name}</span>
              </span>
              <span className="ms-hero-frame-img">
                <PlateImage src={lead.image} sizes="(max-width: 1024px) 92vw, 40rem" priority alt={lead.name} />
                <Handles />
              </span>
              <DimBadge className="ms-hero-dim">{formatPrice(lead.price)}</DimBadge>
            </Link>
          ) : (
            <div className="ms-hero-frame ms-hero-frame--main ms-hero-frame--blank">
              <span className="ms-hero-frame-label">
                <span>#</span>
                {store.name}
              </span>
              <span className="ms-hero-frame-img">
                <span className="ms-monogram absolute inset-0">{[...store.name.trim()][0]}</span>
                <Handles />
              </span>
            </div>
          )}

          <Cursor name={st("أنت")} tone="pink" className="ms-hero-cursor2" />
          <span className="ms-hero-swatches" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
      </Wrap>
    </section>
  );
}

/** The strip: the headline on one line under a ruler, then the work running
 *  past as a film strip of frames (it holds still on hover and without motion). */
function Strip({ banners, store, products, categories }: { banners: BannerData[]; store: Store; products: ProductCardData[]; categories: CategoryLink[] }) {
  const [main] = banners;
  const { title, subtitle } = copyOf(store, main);
  const frames = products.filter((p) => p.image && !p.image.includes("product-placeholder")).slice(0, 10);
  const loop = frames.length >= 4 ? [...frames, ...frames] : frames;
  return (
    <section className="ms-hero-strip">
      <Ruler className="ms-hero-ruler" />
      <Wrap className="ms-hero-strip-copy">
        <FrameLabel className="ms-rise">{store.name}</FrameLabel>
        <h1 className="ms-display-xl ms-rise text-balance" style={delay(1)}>
          {title}
        </h1>
        <div className="ms-hero-strip-row">
          {subtitle && (
            <p className="ms-lead ms-rise text-balance" style={delay(2)}>
              {subtitle}
            </p>
          )}
          <Ctas store={store} banner={main} />
        </div>
        <LayerChips categories={categories} storeSlug={store.slug} />
      </Wrap>
      {frames.length > 0 && (
        <div className="ms-filmstrip" data-loop={frames.length >= 4 || undefined}>
          <ul>
            {loop.map((p, i) => (
              <li key={`${p.id}-${i}`} aria-hidden={i >= frames.length || undefined}>
                <Link href={buildStoreUrl(store.slug, `/products/${p.slug}`)} tabIndex={i >= frames.length ? -1 : undefined} className="ms-film">
                  <span className="ms-film-label">
                    <span>{num(i % frames.length + 1)}</span>
                    <span className="truncate">{p.name}</span>
                  </span>
                  <span className="ms-film-img">
                    <PlateImage src={p.image} sizes="18rem" alt={p.name} />
                  </span>
                  <DimBadge className="ms-film-dim">{formatPrice(p.price)}</DimBadge>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** The type specimen: the store's name or headline set huge between guides,
 *  the way a type designer shows a face — no pictures, all letters. */
function Specimen({ store, banners, categories }: { store: Store; banners: BannerData[]; categories: CategoryLink[] }) {
  const [main] = banners;
  const { title, subtitle } = copyOf(store, main);
  return (
    <section className="ms-hero-type">
      <Ruler className="ms-hero-ruler" />
      <span aria-hidden className="ms-guide ms-guide--x" />
      <span aria-hidden className="ms-guide ms-guide--y" />
      <Wrap className="ms-hero-type-inner">
        <FrameLabel className="ms-rise">{store.name}</FrameLabel>
        <div className="ms-hero-sel ms-hero-sel--type ms-rise" style={delay(1)}>
          <h1 className="ms-display-type text-balance">{title}</h1>
          <Handles />
          <Cursor name={store.name} className="ms-hero-cursor" />
        </div>
        {subtitle && (
          <p className="ms-lead ms-rise mx-auto max-w-2xl text-balance" style={delay(2)}>
            {subtitle}
          </p>
        )}
        <div className="flex justify-center">
          <Ctas store={store} banner={main} />
        </div>
        <div className="flex justify-center">
          <LayerChips categories={categories} storeSlug={store.slug} />
        </div>
      </Wrap>
    </section>
  );
}

/** Casho Marsam's hero, one per Studio "hero" style: the canvas (split), the
 *  full-screen artboards (fullscreen), the film strip (compact) and the type
 *  specimen (minimal). */
export default function Hero({ style, store, banners, products, categories }: { style: HeroStyle; store: Store; banners: BannerData[]; products: ProductCardData[]; categories: CategoryLink[] }) {
  if (style === "minimal") return <Specimen store={store} banners={banners} categories={categories} />;
  if (style === "compact") return <Strip banners={banners} store={store} products={products} categories={categories} />;
  if (style === "fullscreen" && banners.length > 0) return <HeroSlides banners={banners.slice(0, 5)} storeSlug={store.slug} storeName={store.name} />;
  return <Canvas banners={banners} store={store} categories={categories} products={products} />;
}
