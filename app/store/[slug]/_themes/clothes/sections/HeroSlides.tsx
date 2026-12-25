"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { BannerData, ProductCardData } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { PlateImage, Price, btn, delay, num2 } from "../ui";
import { st } from "@/lib/i18n/storefront";

const INTERVAL = 6500;
const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** The slideshow: banners fill the screen one at a time under a clear header,
 *  the big copy low on the start, the slide's number and the next slide's
 *  title on the end, and the season's pieces
 *  (real featured products) as small shoppable cards on the end. Thin lines
 *  count the slides and fill with time; autoplay stops on hover, focus, the
 *  pause button or reduced motion. */
export default function HeroSlides({ banners, storeSlug, pieces }: { banners: BannerData[]; storeSlug: string; pieces: ProductCardData[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  const many = banners.length > 1;
  const running = many && !paused && !held && !reduced;
  const shown = pieces.slice(0, 2);

  const go = useCallback((i: number) => setIndex((i + banners.length) % banners.length), [banners.length]);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [running, index, go]);

  return (
    <section
      className="cl-hero"
      data-under
      aria-roledescription={many ? "carousel" : undefined}
      aria-label={st("عروض المتجر")}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setHeld(false)}
    >
      {banners.map((b, i) => {
        const on = i === index;
        return (
          <div key={b.id} className="cl-slide" data-on={on} aria-hidden={!on} inert={!on} aria-roledescription={many ? "slide" : undefined}>
            <div className="cl-slide-media">
              <BannerImage banner={b} sizes="100vw" priority={i === 0} className="cl-slide-img object-cover" />
            </div>
            <span aria-hidden className="cl-shade" />
            <div className="cl-wrap cl-hero-copy">
              {i === 0 ? <h1 className="cl-hero-title cl-rise text-balance">{b.title}</h1> : <h2 className="cl-hero-title cl-rise text-balance">{b.title}</h2>}
              {b.subtitle && (
                <p className="cl-hero-sub cl-rise text-balance" style={delay(1)}>
                  {b.subtitle}
                </p>
              )}
              <div className="cl-hero-ctas cl-rise" style={delay(2)}>
                {b.link ? (
                  <BannerLink banner={b} storeSlug={storeSlug} className={btn({ variant: "light" })}>
                    {b.cta}
                  </BannerLink>
                ) : (
                  <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ variant: "light" })}>
                    {st("تسوّق الكوليكشن")}
                  </Link>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {shown.length > 0 && (
        <aside aria-label={st("من الموسم")} className="cl-hero-pieces max-lg:hidden">
          <p className="cl-hero-pieces-label">{st("من الموسم")}</p>
          <ul>
            {shown.map((p, i) => (
              <li key={p.id} className="cl-rise" style={delay(3 + i)}>
                <Link href={buildStoreUrl(storeSlug, `/products/${p.slug}`)} className="cl-piece group">
                  <span className="cl-piece-media">
                    <PlateImage src={p.image} sizes="72px" className="cl-zoom" />
                  </span>
                  <span className="min-w-0">
                    <span className="cl-piece-name">{p.name}</span>
                    <Price price={p.price} compareAt={p.compareAtPrice} size="sm" save={false} />
                    <span className="cl-piece-cta">{st("شوف القطعة")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {many && (
        <div className="cl-hero-count max-sm:hidden" aria-hidden>
          <span className="cl-hero-count-now">{num2(index + 1)}</span>
          <span className="cl-hero-count-all">/ {num2(banners.length)}</span>
          <button type="button" tabIndex={-1} onClick={() => go(index + 1)} className="cl-hero-next">
            <span className="cl-hero-next-label">{st("اللي بعده")}</span>
            <span className="cl-hero-next-title">{banners[(index + 1) % banners.length].title}</span>
          </button>
        </div>
      )}

      {many && (
        <div className="cl-hero-dots">
          <ol className="flex items-center gap-2">
            {banners.map((b, i) => (
              <li key={b.id}>
                <button type="button" onClick={() => go(i)} aria-label={st("العرض {0}: {1}", i + 1, b.title)} aria-current={i === index} className="cl-dot">
                  <i key={`${index}-${running}`} data-run={i === index && running} />
                </button>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? st("تشغيل العروض") : st("إيقاف العروض")} className="cl-icon cl-icon--sm text-white">
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
      )}
    </section>
  );
}
