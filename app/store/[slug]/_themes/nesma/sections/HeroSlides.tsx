"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { BannerData } from "../../types";
import { BannerLink } from "../../shared/banner";
import { motionOff } from "../../shared/motion";
import { Kicker, Wave, btn, delay } from "../ui";
import { st } from "@/lib/i18n/storefront";

const INTERVAL = 6000;
const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** The slides' clock: autoplay that stops on hover, focus, the pause button,
 *  reduced motion or the Studio's "no motion". */
function useSlides(count: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const still = useSyncExternalStore(subscribeReduced, motionOff, () => false);
  const many = count > 1;
  const running = many && !paused && !held && !still;
  const go = useCallback((i: number) => setIndex((i + count) % count), [count]);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [running, index, go]);

  const hold = {
    onMouseEnter: () => setHeld(true),
    onMouseLeave: () => setHeld(false),
    onFocus: () => setHeld(true),
    onBlur: (e: React.FocusEvent<HTMLElement>) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setHeld(false),
  };

  // A sideways swipe on phones turns the slide (the reading direction decides which way is "next").
  const startX = useRef<number | null>(null);
  const swipe = {
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      startX.current = e.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      const from = startX.current;
      startX.current = null;
      const to = e.changedTouches[0]?.clientX;
      if (!many || from == null || to == null || Math.abs(to - from) < 40) return;
      const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
      const forward = rtl ? to > from : to < from;
      go(index + (forward ? 1 : -1));
    },
  };
  return { index, go, many, running, paused, setPaused, hold, swipe };
}

type Slides = ReturnType<typeof useSlides>;

function Dots({ banners, index, running, paused, go, setPaused, className }: Pick<Slides, "index" | "running" | "paused" | "go" | "setPaused"> & { banners: BannerData[]; className?: string }) {
  return (
    <div className={cn("ns-dots", className)}>
      <ol className="flex items-center gap-1.5">
        {banners.map((b, i) => (
          <li key={b.id}>
            <button type="button" onClick={() => go(i)} aria-label={st("العرض {0}: {1}", i + 1, b.title)} aria-current={i === index} className="ns-dot">
              <i key={`${index}-${running}`} data-run={i === index && running} />
            </button>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? st("تشغيل العروض") : st("إيقاف العروض")} className="ns-icon ns-icon--sm">
        {paused ? <Play /> : <Pause />}
      </button>
    </div>
  );
}

/** The banner as its merchant made it: the whole picture at its own shape —
 *  never cropped, nothing written over it — with the phone art on phones.
 *  The width/height only reserve room until the real picture arrives. */
export function PosterImage({ banner, eager, className }: { banner: BannerData; eager?: boolean; className?: string }) {
  return (
    <picture className="contents">
      {banner.mobileImage && <source media="(max-width: 639px)" srcSet={banner.mobileImage} width={1080} height={1080} />}
      {/* A plain <img>: the whole design at its own shape (next/image is unoptimized in this app anyway). */}
      <img
        src={banner.image}
        alt={banner.title}
        width={1600}
        height={600}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        className={cn("ns-poster-img", className)}
      />
    </picture>
  );
}

/** Studio hero "fullscreen" (Nesma's default) — the poster: each banner shown
 *  exactly as designed, edge to edge, the whole picture a link. Merchants who
 *  design their banners with their own words and button get them as made;
 *  the dots and arrows sit outside the picture so nothing covers it. */
export function PosterHero({ banners, storeSlug, storeName }: { banners: BannerData[]; storeSlug: string; storeName: string }) {
  const s = useSlides(banners.length);
  return (
    <section className="ns-poster" aria-roledescription={s.many ? "carousel" : undefined} aria-label={st("عروض المتجر")} {...s.hold}>
      <h1 className="sr-only">{storeName}</h1>
      <div className="ns-poster-frame">
        <div className="ns-poster-stack" {...s.swipe}>
          {banners.map((b, i) => {
            const on = i === s.index;
            return (
              <div key={b.id} className="ns-poster-slide" data-on={on} aria-hidden={!on} inert={!on} aria-roledescription={s.many ? "slide" : undefined}>
                <BannerLink banner={b} storeSlug={storeSlug} className="ns-poster-link" aria-label={b.link ? `${b.title} — ${b.cta}` : undefined}>
                  <PosterImage banner={b} eager={i === 0} />
                </BannerLink>
              </div>
            );
          })}
        </div>
        {s.many && (
          <>
            <button type="button" onClick={() => s.go(s.index - 1)} aria-label={st("العرض السابق")} className="ns-poster-arrow" data-side="prev">
              <ChevronRight className="rtl:block ltr:hidden" />
              <ChevronLeft className="ltr:block rtl:hidden" />
            </button>
            <button type="button" onClick={() => s.go(s.index + 1)} aria-label={st("العرض التالي")} className="ns-poster-arrow" data-side="next">
              <ChevronLeft className="rtl:block ltr:hidden" />
              <ChevronRight className="ltr:block rtl:hidden" />
            </button>
          </>
        )}
      </div>
      {s.many && <Dots banners={banners} {...s} className="ns-poster-dots" />}
    </section>
  );
}

function Cta({ banner, storeSlug }: { banner: BannerData; storeSlug: string }) {
  return banner.link ? (
    <BannerLink banner={banner} storeSlug={storeSlug} className={btn({ size: "lg" })}>
      {banner.cta}
    </BannerLink>
  ) : (
    <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ size: "lg" })}>
      {st("تسوق الآن")}
    </Link>
  );
}

/** Studio hero "split": for banners that are plain photos — the words (the
 *  banner's title, line and button) on the start, the picture on the end in
 *  a soft frame, still whole. Slides change the words and picture together. */
export function SplitHero({ banners, storeSlug }: { banners: BannerData[]; storeSlug: string }) {
  const s = useSlides(banners.length);
  return (
    <section className="ns-split" aria-roledescription={s.many ? "carousel" : undefined} aria-label={st("عروض المتجر")} {...s.hold}>
      <div className="ns-wrap ns-split-grid">
        <div className="ns-stack ns-split-copy">
          {banners.map((b, i) => {
            const on = i === s.index;
            return (
              <div key={b.id} className="ns-slide" data-on={on} aria-hidden={!on} inert={!on}>
                {b.subtitle && b.title && <Kicker className="ns-rise">{st("جديدنا")}</Kicker>}
                {i === 0 ? <h1 className="ns-hero-title ns-rise text-balance" style={delay(1)}>{b.title}</h1> : <h2 className="ns-hero-title ns-rise text-balance" style={delay(1)}>{b.title}</h2>}
                <Wave className="ns-hero-wave ns-rise" style={delay(1)} />
                {b.subtitle && (
                  <p className="ns-lead ns-rise mt-4 max-w-lg text-balance" style={delay(2)}>
                    {b.subtitle}
                  </p>
                )}
                <div className="ns-hero-ctas ns-rise" style={delay(3)}>
                  <Cta banner={b} storeSlug={storeSlug} />
                  <Link href={buildStoreUrl(storeSlug, "/categories")} className={btn({ variant: "outline", size: "lg" })}>
                    {st("تصفّح الأقسام")}
                  </Link>
                </div>
              </div>
            );
          })}
          {s.many && <Dots banners={banners} {...s} className="ns-split-dots" />}
        </div>

        <div className="ns-split-art ns-rise" style={delay(1)}>
          <div className="ns-poster-stack" {...s.swipe}>
            {banners.map((b, i) => (
              <div key={b.id} className="ns-poster-slide" data-on={i === s.index} aria-hidden={i !== s.index}>
                <BannerLink banner={b} storeSlug={storeSlug} className="ns-poster-link" tabIndex={-1}>
                  <PosterImage banner={b} eager={i === 0} />
                </BannerLink>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
