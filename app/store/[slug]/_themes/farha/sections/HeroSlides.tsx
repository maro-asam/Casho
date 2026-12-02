"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { BannerData } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { motionOff } from "../../shared/motion";
import { Bow, Hand, Ribbon, btn, delay } from "../ui";
import { st } from "@/lib/i18n/storefront";

const INTERVAL = 6500;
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
  return { index, go, many, running, paused, setPaused, hold };
}

function Dots({ banners, index, running, paused, go, setPaused, className }: { banners: BannerData[]; index: number; running: boolean; paused: boolean; go: (i: number) => void; setPaused: (fn: (p: boolean) => boolean) => void; className?: string }) {
  return (
    <div className={cn("fr-hero-dots", className)}>
      <ol className="flex items-center gap-2">
        {banners.map((b, i) => (
          <li key={b.id}>
            <button type="button" onClick={() => go(i)} aria-label={st("العرض {0}: {1}", i + 1, b.title)} aria-current={i === index} className="fr-dot">
              <i key={`${index}-${running}`} data-run={i === index && running} />
            </button>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? st("تشغيل العروض") : st("إيقاف العروض")} className="fr-icon fr-icon--sm">
        {paused ? <Play /> : <Pause />}
      </button>
    </div>
  );
}

function Cta({ banner, storeSlug, variant }: { banner: BannerData; storeSlug: string; variant: "solid" | "light" }) {
  return banner.link ? (
    <BannerLink banner={banner} storeSlug={storeSlug} className={btn({ variant, size: "lg" })}>
      {banner.cta}
    </BannerLink>
  ) : (
    <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ variant, size: "lg" })}>
      {st("اختار هديتك")}
    </Link>
  );
}

/** Studio hero "split" (the theme's default): the words on the start, the
 *  banner on the end inside a wrapped box — a satin ribbon crossing its
 *  corner, the bow on the knot and a tag hanging from it signed by the store.
 *  Slides change the words and the photo together. */
export function GiftBoxHero({ banners, storeSlug, storeName }: { banners: BannerData[]; storeSlug: string; storeName: string }) {
  const s = useSlides(banners.length);
  return (
    <section className="fr-gifthero" aria-roledescription={s.many ? "carousel" : undefined} aria-label={st("عروض المتجر")} {...s.hold}>
      <div className="fr-wrap fr-gifthero-grid">
        <div className="fr-stack fr-gifthero-copy">
          {banners.map((b, i) => {
            const on = i === s.index;
            return (
              <div key={b.id} className="fr-slide" data-on={on} aria-hidden={!on} inert={!on}>
                <Hand as="p" className="fr-hero-hand fr-rise">
                  {st("لكل مناسبة هدية")}
                </Hand>
                {i === 0 ? <h1 className="fr-hero-title fr-rise text-balance" style={delay(1)}>{b.title}</h1> : <h2 className="fr-hero-title fr-rise text-balance" style={delay(1)}>{b.title}</h2>}
                {b.subtitle && (
                  <p className="fr-lead fr-rise mt-4 max-w-lg text-balance" style={delay(2)}>
                    {b.subtitle}
                  </p>
                )}
                <div className="fr-hero-ctas fr-rise" style={delay(3)}>
                  <Cta banner={b} storeSlug={storeSlug} variant="solid" />
                  <Link href={buildStoreUrl(storeSlug, "/categories")} className={btn({ variant: "outline", size: "lg" })}>
                    {st("تصفّح الأقسام")}
                  </Link>
                </div>
              </div>
            );
          })}
          {s.many && <Dots banners={banners} {...s} className="fr-gifthero-dots" />}
        </div>

        <div className="fr-giftbox fr-rise" style={delay(1)}>
          <div className="fr-giftbox-media fr-stack">
            {banners.map((b, i) => (
              <div key={b.id} className="fr-slide" data-on={i === s.index} aria-hidden={i !== s.index}>
                <BannerImage banner={b} sizes="(max-width: 1024px) 100vw, 50vw" priority={i === 0} className="fr-slide-img object-cover" />
              </div>
            ))}
          </div>
          <Ribbon dir="v" className="fr-giftbox-rv" />
          <Ribbon dir="h" className="fr-giftbox-rh" />
          <Bow className="fr-giftbox-bow" />
          <span aria-hidden className="fr-giftbox-tag">
            <span className="fr-hand">{st("مع حب")}</span>
            <span className="fr-giftbox-tag-name">{storeName}</span>
          </span>
        </div>
      </div>
    </section>
  );
}

/** Studio hero "fullscreen": the banner fills the screen with a ribbon tied
 *  down its start side, the bow under the header, and the words on a folded
 *  gift card tucked against the ribbon. */
export function RibbonHero({ banners, storeSlug }: { banners: BannerData[]; storeSlug: string }) {
  const s = useSlides(banners.length);
  return (
    <section className="fr-fullhero" data-under aria-roledescription={s.many ? "carousel" : undefined} aria-label={st("عروض المتجر")} {...s.hold}>
      {banners.map((b, i) => {
        const on = i === s.index;
        return (
          <div key={b.id} className="fr-slide" data-on={on} aria-hidden={!on} inert={!on} aria-roledescription={s.many ? "slide" : undefined}>
            <div className="fr-slide-media">
              <BannerImage banner={b} sizes="100vw" priority={i === 0} className="fr-slide-img object-cover" />
            </div>
            <span aria-hidden className="fr-shade" />
            <div className="fr-wrap fr-fullhero-copy">
              <div className="fr-notecard fr-rise">
                <Hand as="p" className="fr-hero-hand">
                  {st("لكل مناسبة هدية")}
                </Hand>
                {i === 0 ? <h1 className="fr-hero-title text-balance">{b.title}</h1> : <h2 className="fr-hero-title text-balance">{b.title}</h2>}
                {b.subtitle && <p className="fr-lead mt-3 text-balance">{b.subtitle}</p>}
                <div className="fr-hero-ctas">
                  <Cta banner={b} storeSlug={storeSlug} variant="solid" />
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <Ribbon dir="v" className="fr-fullhero-ribbon" />
      <Bow className="fr-fullhero-bow" />
      {s.many && <Dots banners={banners} {...s} className="fr-fullhero-dots" />}
    </section>
  );
}
