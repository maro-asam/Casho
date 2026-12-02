// Home blocks on the storefront: a merchant image or banner placed between
// any two home sections (see lib/home-blocks). Theme-agnostic — an image is
// shown whole at its own shape; a banner is handed to the active theme's own
// custom-banner design, so it always looks native.

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { HeroBannerSettings } from "@/types/store-theme.types";
import type { HomeBlockView } from "../types";
import { HomeBlockPlaceholder } from "./home-block-placeholder";

const href = (block: HomeBlockView, storeSlug: string) =>
  block.link ? (block.link.external ? block.link.href : buildStoreUrl(storeSlug, block.link.href)) : null;

/** A banner block as the theme's custom-banner content. */
export function heroBannerFromBlock(block: HomeBlockView, storeSlug: string): HeroBannerSettings {
  return {
    backgroundImage: block.image,
    // "" (not undefined) so a theme's default welcome text never fills a blank.
    headline: block.headline ?? "",
    subheadline: block.subheadline ?? "",
    buttonText: block.buttonText,
    buttonLink: href(block, storeSlug) ?? undefined,
    textAlign: block.textAlign,
    overlayOpacity: block.overlayOpacity,
  };
}

/** The image whole, edge to edge or inside the page margins, optionally linked.
 *  The saved shape reserves its space so nothing jumps while it loads. */
export function HomeImageBlock({ block, storeSlug }: { block: HomeBlockView; storeSlug: string }) {
  if (!block.image) return null;
  const phoneRatio = block.mobileImage ? block.mobileRatio : block.ratio;
  const contained = block.width === "contained";
  const style = { "--hb-r": block.ratio, "--hb-rm": phoneRatio } as CSSProperties;

  const picture = (
    <picture>
      {block.mobileImage && <source media="(max-width: 639px)" srcSet={block.mobileImage} />}
      {/* A plain <img>: the whole image at its own shape (next/image is unoptimized in this app anyway). */}
      <img
        src={block.image}
        alt={block.alt}
        loading="lazy"
        decoding="async"
        style={style}
        className={cn(
          "block h-auto w-full object-cover",
          phoneRatio ? "aspect-(--hb-rm)" : "aspect-auto",
          block.ratio ? "sm:aspect-(--hb-r)" : "sm:aspect-auto",
          contained && "rounded-[var(--radius)]",
        )}
      />
    </picture>
  );

  const target = href(block, storeSlug);
  const linkClass = cn("block", contained && "overflow-hidden rounded-[var(--radius)]", target && "transition-opacity hover:opacity-95");
  const linked = !target ? (
    <div className={linkClass}>{picture}</div>
  ) : block.link?.external ? (
    <a href={target} className={linkClass} {...(block.link.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {picture}
    </a>
  ) : (
    <Link href={target} className={linkClass} {...(block.link?.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {picture}
    </Link>
  );

  return (
    <section aria-label={block.alt || undefined} className={cn("store-home-block", contained && "mx-auto w-full max-w-[1400px] px-4 py-3 sm:px-6 sm:py-5 lg:px-8")}>
      {linked}
    </section>
  );
}

/**
 * One block → what the page shows: the image, the theme's banner (`banner`
 * draws the theme's custom banner with the given content), or — while it has
 * nothing to show — a placeholder only the Studio canvas sees.
 */
export function renderHomeBlock(block: HomeBlockView | undefined, storeSlug: string, banner: (content: HeroBannerSettings) => ReactNode): ReactNode {
  if (!block) return null;
  if (block.kind === "image") return block.image ? <HomeImageBlock block={block} storeSlug={storeSlug} /> : <HomeBlockPlaceholder kind="image" />;
  return block.image || block.headline ? banner(heroBannerFromBlock(block, storeSlug)) : <HomeBlockPlaceholder kind="banner" />;
}
