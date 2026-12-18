"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { BannerData, ProductCardData } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { PlateImage, Price, btn, delay } from "../ui";
import { useSlides } from "./HeroSlides";
import { st } from "@/lib/i18n/storefront";

const pad = (n: number) => String(n).padStart(2, "0");

/** Studio hero "fullscreen" (Beit's default) — the showroom: each banner is a
 *  whole room filling the screen under a clear header, its words low on the
 *  start like a gallery caption, and real in-stock pieces from the store as
 *  price tags on the end (a row under the room on phones). A numbered counter
 *  with thin bars turns the rooms; autoplay stops on hover, focus, the pause
 *  button, reduced motion or the Studio's "no motion". */
export default function Showroom({ banners, storeSlug, storeName, pieces }: { banners: BannerData[]; storeSlug: string; storeName: string; pieces: ProductCardData[] }) {
  const s = useSlides(banners.length);
  const tags = pieces.filter((p) => p.image && !p.image.includes("product-placeholder")).slice(0, 3);
  const current = banners[s.index] ?? banners[0];

  return (
    <section className="bt-room" data-under aria-roledescription={s.many ? "carousel" : undefined} aria-label={st("عروض المتجر")} {...s.hold}>
      {!current?.title && <h1 className="sr-only">{storeName}</h1>}
      <div className="bt-room-stage" {...s.swipe}>
        {banners.map((b, i) => {
          const on = i === s.index;
          return (
            <div key={b.id} className="bt-room-slide" data-on={on} aria-hidden={!on} inert={!on} aria-roledescription={s.many ? "slide" : undefined}>
              <div className="bt-room-media">
                <BannerImage banner={b} sizes="100vw" priority={i === 0} className="bt-room-img object-cover" />
              </div>
              <span aria-hidden className="bt-room-shade" />
              <div className="bt-wrap bt-room-copy">
                {b.title && (
                  <>
                    <p className="bt-room-kicker bt-rise">{s.many ? st("من المعرض · {0}", pad(i + 1)) : st("من المعرض")}</p>
                    {i === 0 ? <h1 className="bt-room-title bt-rise text-balance" style={delay(1)}>{b.title}</h1> : <h2 className="bt-room-title bt-rise text-balance" style={delay(1)}>{b.title}</h2>}
                  </>
                )}
                {b.subtitle && (
                  <p className="bt-room-sub bt-rise text-balance" style={delay(2)}>
                    {b.subtitle}
                  </p>
                )}
                <div className="bt-hero-ctas bt-rise" style={delay(3)}>
                  {b.link ? (
                    <BannerLink banner={b} storeSlug={storeSlug} className={btn({ variant: "light", size: "lg" })}>
                      {b.cta}
                    </BannerLink>
                  ) : (
                    <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ variant: "light", size: "lg" })}>
                      {st("تسوّق القطع")}
                    </Link>
                  )}
                  <Link href={buildStoreUrl(storeSlug, "/categories")} className={btn({ variant: "ghost-light", size: "lg" })}>
                    {st("تسوّق بالأوضة")}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}

        {tags.length > 0 && (
          <aside aria-label={st("قطع من المعرض")} className="bt-room-tags">
            <ul>
              {tags.map((p, i) => (
                <li key={p.id} className="bt-rise" style={delay(3 + i)}>
                  <Link href={buildStoreUrl(storeSlug, `/products/${p.slug}`)} className="bt-tag group">
                    <span aria-hidden className="bt-tag-pin" />
                    <span className="bt-tag-media">
                      <PlateImage src={p.image} sizes="64px" className="bt-zoom" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="bt-tag-name">{p.name}</span>
                      <Price price={p.price} compareAt={p.compareAtPrice} size="sm" save={false} />
                    </span>
                    <span aria-hidden className="bt-tag-go">
                      <ArrowLeft className="rtl:block ltr:hidden" />
                      <ArrowRight className="ltr:block rtl:hidden" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}

        {s.many && (
          <div className="bt-room-count">
            <span className="bt-room-num">
              <b>{pad(s.index + 1)}</b> / {pad(banners.length)}
            </span>
            <ol className="flex items-center gap-1.5">
              {banners.map((b, i) => (
                <li key={b.id}>
                  <button type="button" onClick={() => s.go(i)} aria-label={st("العرض {0}: {1}", i + 1, b.title)} aria-current={i === s.index} className="bt-room-bar">
                    <i key={`${s.index}-${s.running}`} data-run={i === s.index && s.running} />
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => s.setPaused((p) => !p)} aria-label={s.paused ? st("تشغيل العروض") : st("إيقاف العروض")} className="bt-room-pause">
              {s.paused ? <Play /> : <Pause />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
