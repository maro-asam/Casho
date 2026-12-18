import Image from "next/image";
import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { readableOn } from "@/lib/theme/contrast";
import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type {
  AboutBrandContent,
  CollectionsContent,
  HeroBannerSettings,
  NewsletterContent,
  OfferStripContent,
  RichTextSettings,
  SocialProofContent,
  TestimonialsContent,
  WhyChooseUsContent,
} from "@/types/store-theme.types";
import type { CategoryLink } from "../../types";
import { joinMessage, waWith } from "../lib/beit";
import { Arrow, Band, CategoryArt, Kicker, Rating, SectionHead, Rule, Wrap, btn, delay } from "../ui";
import { st } from "@/lib/i18n/storefront";

// Merchant-configured sections in Beit's language. Each renders only the
// merchant's own content (or real store data), never placeholder claims.
// Empty ones return null and BeitHome shows a Studio-only marker instead.

/** The offer strip on the mist band: the merchant's lines divided by small
 *  waves, drifting slowly when there's motion (two copies make the loop
 *  seamless). */
export function OfferStrip({ content }: { content?: OfferStripContent }) {
  const items = content?.items?.map((s) => s.trim()).filter(Boolean) ?? [];
  if (items.length === 0) return null;
  const row = (hidden?: boolean) => (
    <ul aria-hidden={hidden} className="bt-offer-row">
      {items.map((t, i) => (
        <li key={i}>
          <span>{t}</span>
          <span aria-hidden className="bt-offer-dot" />
        </li>
      ))}
    </ul>
  );
  return (
    <section data-tone="alt" aria-label={st("عروض المتجر")} className="bt-offer">
      <div className="bt-offer-track">
        {row()}
        {row(true)}
      </div>
    </section>
  );
}

/** "Why us": the merchant's reasons in quiet columns under a hairline, each
 *  under its own emoji. */
export function Promises({ content, storeName }: { content?: WhyChooseUsContent; storeName: string }) {
  const cards = content?.cards?.filter((c) => c.title?.trim()).slice(0, 4) ?? [];
  if (cards.length === 0) return null;
  return (
    <Band className="bt-section bt-section--lined">
      <Wrap>
        {content?.headline && <SectionHead kicker={storeName} title={content.headline} />}
        <ul className="bt-promises" style={{ ["--n" as string]: cards.length }}>
          {cards.map((c, i) => (
            <li key={i} className="bt-reveal" style={delay(i)}>
              {c.icon && (
                <span aria-hidden className="bt-promise-icon">
                  {c.icon}
                </span>
              )}
              <h3 className="bt-h3 mt-4">{c.title}</h3>
              {c.description && <p className="mt-2 text-sm leading-6 text-(--bt-ink-2)">{c.description}</p>}
            </li>
          ))}
        </ul>
      </Wrap>
    </Band>
  );
}

/** The merchant's numbers set large, divided by hairlines. */
export function Stats({ content }: { content?: SocialProofContent }) {
  const stats = content?.stats?.filter((s) => s.value?.trim()).slice(0, 4) ?? [];
  if (stats.length === 0) return null;
  return (
    <Band tone="alt" className="bt-section">
      <Wrap>
        {content?.headline && <SectionHead align="center" title={content.headline} />}
        <ul className="bt-stats" style={{ ["--n" as string]: stats.length }}>
          {stats.map((s, i) => (
            <li key={i} className="bt-reveal min-w-0" style={delay(i)}>
              <span className="bt-stat-value">{s.value}</span>
              <span className="mt-3 block text-sm text-(--bt-ink-2)">
                {s.icon && <span aria-hidden>{s.icon} </span>}
                {s.label}
              </span>
            </li>
          ))}
        </ul>
      </Wrap>
    </Band>
  );
}

/** Customer words as cards on the stone band, stars on top and the name
 *  under; they slide sideways on phones. */
export function Testimonials({ content }: { content?: TestimonialsContent }) {
  const items = content?.items?.filter((t) => t.text?.trim()).slice(0, 9) ?? [];
  if (items.length === 0) return null;
  return (
    <Band tone="alt" className="bt-section">
      <Wrap>
        <SectionHead align="center" title={content?.headline || st("قالوا عننا")} />
      </Wrap>
      <ul className="bt-voices" data-n={Math.min(items.length, 3)}>
        {items.map((t, i) => (
          <li key={i} className="bt-voice bt-reveal" style={delay(Math.min(i, 4))}>
            {t.rating ? <Rating value={t.rating} /> : null}
            <blockquote className="bt-voice-text">{t.text}</blockquote>
            <figcaption className="bt-voice-by">
              {t.avatar ? (
                <span className="relative size-9 shrink-0 overflow-hidden rounded-full">
                  <Image src={t.avatar} alt="" fill sizes="36px" className="object-cover" />
                </span>
              ) : null}
              <span>{t.name}</span>
            </figcaption>
          </li>
        ))}
      </ul>
    </Band>
  );
}

/** Heading and paragraph; width, alignment and background come from the
 *  Studio, and the text keeps its contrast on whatever background is picked. */
export function RichText({ content }: { content?: RichTextSettings }) {
  if (!content?.heading?.trim() && !content?.paragraph?.trim()) return null;
  const width = content.width === "narrow" ? "max-w-2xl" : content.width === "wide" ? "max-w-5xl" : content.width === "full" ? "max-w-none" : "max-w-3xl";
  const align = content.textAlign === "left" ? "text-left" : content.textAlign === "right" ? "text-right" : "text-center";
  const bg = content.backgroundColor;
  const ink = bg && /^#[0-9a-f]{6}$/i.test(bg) ? readableOn(bg) : undefined;
  return (
    <Band className="bt-section">
      <Wrap>
        <div className={cn("bt-reveal mx-auto", width, align)} style={bg ? { background: bg, padding: "clamp(2rem, 5vw, 4.5rem)", color: ink, borderRadius: "var(--bt-r)" } : undefined}>
          {content.heading && (
            <h2 className="bt-h1 text-balance" style={ink ? { color: ink } : undefined}>
              {content.heading}
            </h2>
          )}
          {content.paragraph && (
            <p className={cn("bt-lead mt-5 whitespace-pre-line", align === "text-center" && "mx-auto")} style={ink ? { color: ink, opacity: 0.82 } : undefined}>
              {content.paragraph}
            </p>
          )}
        </div>
      </Wrap>
    </Band>
  );
}

/** The Studio "custom banner" (and every banner block placed between
 *  sections). A picture with no words is shown whole, as designed, the whole
 *  of it a link. With words, they sit beside the picture — never over it —
 *  on the start or the end as the merchant aligned them. */
export function MediaBanner({ content, storeSlug, dir }: { content?: HeroBannerSettings; storeSlug: string; dir: "rtl" | "ltr" }) {
  if (!content?.backgroundImage && !content?.headline) return null;
  const href = content.buttonLink?.trim() || buildStoreUrl(storeSlug, "/products");
  const image = content.backgroundImage;
  const words = !!(content.headline?.trim() || content.subheadline?.trim());

  if (image && !words) {
    return (
      <section className="bt-section bt-section--tight">
        <Wrap>
          <Link href={href} className="bt-poster-link bt-banner-poster bt-reveal" aria-label={content.buttonText || st("تسوّق دلوقتي")}>
            {/* A plain <img>: the whole design at its own shape (next/image is unoptimized in this app anyway). */}
            {/* eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape */}
            <img src={image} alt="" width={1600} height={600} loading="lazy" decoding="async" className="bt-poster-img" />
          </Link>
        </Wrap>
      </section>
    );
  }

  const a = content.textAlign ?? "right";
  // Words on the reading start unless the merchant aligned them to the far side.
  const artFirst = a !== "center" && (a === "right") !== (dir === "rtl");
  return (
    <Band tone={image ? "page" : "ink"} className="bt-section">
      <Wrap className="bt-feature" data-media={!!image} data-art-first={artFirst || undefined} data-center={a === "center" || undefined}>
        <div className="bt-feature-copy">
          {content.headline && <h2 className="bt-h1 bt-reveal max-w-[22ch] text-balance">{content.headline}</h2>}
          <Rule className="bt-head-rule bt-reveal" style={delay(1)} />
          {content.subheadline && (
            <p className="bt-lead bt-reveal max-w-xl" style={delay(1)}>
              {content.subheadline}
            </p>
          )}
          <div className="bt-reveal mt-6" style={delay(2)}>
            <Link href={href} className={btn({ variant: image ? "solid" : "light" })}>
              {content.buttonText || st("تسوّق دلوقتي")}
            </Link>
          </div>
        </div>
        {image && (
          <Link href={href} tabIndex={-1} aria-hidden className="bt-feature-art bt-reveal" style={delay(1)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape */}
            <img src={image} alt="" width={1200} height={900} loading="lazy" decoding="async" className="bt-feature-img bt-zoom" />
          </Link>
        )}
      </Wrap>
    </Band>
  );
}

function collectionHref(storeSlug: string, link?: string) {
  const v = link?.trim();
  if (!v) return buildStoreUrl(storeSlug, "/products");
  if (/^https?:\/\//.test(v) || v.startsWith("/")) return v;
  return buildStoreUrl(storeSlug, `/categories/${v}`);
}

/** Collections side by side: each picture whole (designed art keeps its own
 *  words), the name and a "تسوّق" link under it. The Studio has no editor for
 *  this section, so it falls back to the store's own categories and works as
 *  soon as it's on. */
export function Collections({ content, categories, storeSlug }: { content?: CollectionsContent; categories: CategoryLink[]; storeSlug: string }) {
  const own = content?.items?.filter((c) => c.name?.trim()).slice(0, 4) ?? [];
  const items = own.length
    ? own
    : categories
        .filter((c) => c.productCount > 0)
        .sort((a, b) => Number(!!b.image) - Number(!!a.image))
        .slice(0, 4)
        .map((c) => ({ name: c.name, image: c.image ?? undefined, link: c.slug }));
  if (items.length < 2) return null;
  return (
    <Band tone="alt" aria-label={content?.headline || st("المجموعات")} className="bt-section">
      <Wrap>
        <SectionHead title={content?.headline || st("تسوّق المجموعات")} />
        <ul className="bt-collections" data-n={items.length}>
          {items.map((c, i) => (
            <li key={i} className="bt-reveal min-w-0" style={delay(i)}>
              <Link href={collectionHref(storeSlug, c.link)} className="bt-collection group">
                <span className="bt-collection-art">
                  {c.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape
                    <img src={c.image} alt="" width={1000} height={800} loading="lazy" decoding="async" className="bt-collection-img bt-zoom" />
                  ) : (
                    <span className="bt-catcard-plate">
                      <CategoryArt name={c.name} image={null} sizes="1px" />
                    </span>
                  )}
                </span>
                <span className="bt-collection-foot">
                  <span className="bt-collection-name">{c.name}</span>
                  <span className="bt-link text-sm">
                    <span className="bt-underline">{st("تسوّق دلوقتي")}</span>
                    <Arrow />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Wrap>
    </Band>
  );
}

/** The store's story: the merchant's photo in a soft frame with the wave
 *  under it (or the store's initial on a plate), the words beside it. Falls
 *  back to the store's own description. */
export function AboutBrand({ content, storeName, storeSlug, description }: { content?: AboutBrandContent; storeName: string; storeSlug: string; description: string | null }) {
  const text = content?.text?.trim() || description?.trim();
  if (!text && !content?.headline?.trim()) return null;
  const href = content?.ctaLink?.trim() || buildStoreUrl(storeSlug, "/about");
  return (
    <Band className="bt-section">
      <Wrap className="bt-story">
        <div className="bt-story-art bt-reveal">
          {content?.image ? (
            <span className="bt-story-frame">
              <Image src={content.image} alt="" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
            </span>
          ) : (
            <span aria-hidden className="bt-story-monogram">
              {[...storeName.trim()][0]}
            </span>
          )}
        </div>
        <div className="bt-story-copy">
          <Kicker className="bt-reveal">{st("حكايتنا")}</Kicker>
          <h2 className="bt-h1 bt-reveal mt-2 text-balance" style={delay(1)}>
            {content?.headline || st("عن {0}", storeName)}
          </h2>
          <Rule className="bt-head-rule bt-reveal" style={delay(1)} />
          {text && (
            <p className="bt-statement bt-reveal mt-4 whitespace-pre-line" style={delay(2)}>
              {text}
            </p>
          )}
          <div className="bt-reveal mt-7" style={delay(3)}>
            <Link href={href} className={btn({ variant: "outline" })}>
              {content?.ctaText || st("اعرف أكتر")}
            </Link>
          </div>
        </div>
      </Wrap>
    </Band>
  );
}

/** "Join" band. Casho has no newsletter inbox, so instead of a form that goes
 *  nowhere this hands the shopper to the store's WhatsApp (or contact page)
 *  with the merchant's own headline and button. */
export function JoinBand({ content, storeName, storeSlug, whatsappHref }: { content?: NewsletterContent; storeName: string; storeSlug: string; whatsappHref: string | null }) {
  const href = whatsappHref ? waWith(whatsappHref, joinMessage(storeName)) : buildStoreUrl(storeSlug, "/contact");
  const body = (
    <>
      {whatsappHref && <MessageCircle />}
      {content?.ctaText || (whatsappHref ? st("تابع الجديد على واتساب") : st("تواصل معانا"))}
    </>
  );
  return (
    <Band className="bt-section bt-section--lined">
      <Wrap className="bt-join">
        <h2 className="bt-h2 bt-reveal text-balance">{content?.headline || st("الجديد يوصلك الأول")}</h2>
        <p className="bt-lead bt-reveal mx-auto mt-4 max-w-xl text-balance" style={delay(1)}>
          {content?.subheadline || st("أول ما ينزل منتج جديد أو عرض، هنبعتلك.")}
        </p>
        <div className="bt-reveal mt-7" style={delay(2)}>
          {whatsappHref ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className={btn()}>
              {body}
            </a>
          ) : (
            <Link href={href} className={btn()}>
              {body}
            </Link>
          )}
        </div>
      </Wrap>
    </Band>
  );
}
