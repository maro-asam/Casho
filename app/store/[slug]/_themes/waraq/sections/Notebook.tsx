"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { BannerData } from "../../types";
import { BannerLink } from "../../shared/banner";
import { Kicker, Rule, btn, delay, num } from "../ui";
import { PosterImage, useSlides } from "./HeroSlides";
import { st } from "@/lib/i18n/storefront";

/** The spiral between the two pages. */
export function Rings({ count = 9 }: { count?: number }) {
  return (
    <div aria-hidden className="wq-nb-rings">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}

/** Studio hero "fullscreen" (Waraq's default) — an open spiral notebook. The
 *  words page is ruled with a red margin: the banner's title, its line and
 *  the buttons, and the page number at the foot. The other page is squared,
 *  with the banner taped on it whole (never cropped, nothing written over
 *  it). More banners turn the pages; autoplay stops on hover, focus,
 *  reduced motion or the Studio's "no motion". On phones the spiral runs
 *  along the top and the picture comes first. */
export default function Notebook({ banners, storeSlug, storeName }: { banners: BannerData[]; storeSlug: string; storeName: string }) {
  const s = useSlides(banners.length);
  const total = banners.length;

  return (
    <section className="wq-nb" aria-roledescription={s.many ? "carousel" : undefined} aria-label={st("عروض المتجر")}>
      {!banners[0]?.title && <h1 className="sr-only">{storeName}</h1>}
      <div className="wq-wrap">
        <div className="wq-nb-book wq-rise" {...s.hold}>
          <div className="wq-nb-page wq-nb-page--words">
            <div className="wq-stack">
              {banners.map((b, i) => {
                const on = i === s.index;
                return (
                  <div key={b.id} className="wq-slide wq-nb-words" data-on={on} aria-hidden={!on} inert={!on} aria-roledescription={s.many ? "slide" : undefined}>
                    <Kicker className="wq-rise">{storeName}</Kicker>
                    {b.title &&
                      (i === 0 ? (
                        <h1 className="wq-hero-title wq-rise text-balance" style={delay(1)}>
                          {b.title}
                        </h1>
                      ) : (
                        <h2 className="wq-hero-title wq-rise text-balance" style={delay(1)}>
                          {b.title}
                        </h2>
                      ))}
                    {b.title && <Rule className="wq-hero-rule wq-rise" style={delay(1)} />}
                    {b.subtitle && (
                      <p className="wq-lead wq-rise text-balance" style={delay(2)}>
                        {b.subtitle}
                      </p>
                    )}
                    <div className="wq-hero-ctas wq-rise" style={delay(3)}>
                      {b.link ? (
                        <BannerLink banner={b} storeSlug={storeSlug} className={btn({ size: "lg" })}>
                          {b.cta}
                        </BannerLink>
                      ) : (
                        <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ size: "lg" })}>
                          {st("تسوق الآن")}
                        </Link>
                      )}
                      <Link href={buildStoreUrl(storeSlug, "/categories")} className={btn({ variant: "outline", size: "lg" })}>
                        {st("تصفّح الأقسام")}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {s.many && (
              <div className="wq-nb-foot">
                <button type="button" onClick={() => s.go(s.index - 1)} aria-label={st("العرض السابق")} className="wq-nb-turn">
                  <ChevronRight className="rtl:block ltr:hidden" />
                  <ChevronLeft className="ltr:block rtl:hidden" />
                </button>
                <span className="wq-nb-pageno" aria-live="polite">
                  {st("صفحة {0} من {1}", num(s.index + 1), num(total))}
                </span>
                <button type="button" onClick={() => s.go(s.index + 1)} aria-label={st("العرض التالي")} className="wq-nb-turn">
                  <ChevronLeft className="rtl:block ltr:hidden" />
                  <ChevronRight className="ltr:block rtl:hidden" />
                </button>
              </div>
            )}
          </div>

          <Rings />

          <div className="wq-nb-page wq-nb-page--art" {...s.swipe}>
            <div className="wq-stack wq-nb-photos">
              {banners.map((b, i) => (
                <figure key={b.id} className="wq-slide wq-nb-photo" data-on={i === s.index} aria-hidden={i !== s.index}>
                  <span aria-hidden className="wq-tape wq-tape--a" />
                  <span aria-hidden className="wq-tape wq-tape--b" />
                  <BannerLink banner={b} storeSlug={storeSlug} className="wq-nb-photo-link" tabIndex={-1}>
                    <PosterImage banner={b} eager={i === 0} />
                  </BannerLink>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
