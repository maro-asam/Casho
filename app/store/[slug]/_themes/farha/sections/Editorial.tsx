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
import { joinMessage, waWith } from "../lib/farha";
import { Band, CategoryArt, Kicker, Rating, SectionHead, Wrap, btn, delay } from "../ui";
import { st } from "@/lib/i18n/storefront";

// Merchant-configured sections in Farha's language. Each renders only the
// merchant's own content (or real store data), never placeholder claims.
// Empty ones return null and FarhaHome shows a Studio-only marker instead.

/** The offer ribbon on stone: the merchant's lines divided by small dots,
 *  drifting slowly when there's motion (two copies make the loop seamless). */
export function OfferStrip({ content }: { content?: OfferStripContent }) {
  const items = content?.items?.map((s) => s.trim()).filter(Boolean) ?? [];
  if (items.length === 0) return null;
  const row = (hidden?: boolean) => (
    <ul aria-hidden={hidden} className="fr-offer-row">
      {items.map((t, i) => (
        <li key={i}>
          <span>{t}</span>
          <span aria-hidden className="fr-offer-dot" />
        </li>
      ))}
    </ul>
  );
  return (
    <section data-tone="alt" aria-label={st("عروض المتجر")} className="fr-offer">
      <div className="fr-offer-track">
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
    <Band className="fr-section fr-section--lined">
      <Wrap>
        {content?.headline && <SectionHead kicker={storeName} title={content.headline} />}
        <ul className="fr-promises" style={{ ["--n" as string]: cards.length }}>
          {cards.map((c, i) => (
            <li key={i} className="fr-reveal" style={delay(i)}>
              {c.icon && (
                <span aria-hidden className="fr-promise-icon">
                  {c.icon}
                </span>
              )}
              <h3 className="fr-h3 mt-4">{c.title}</h3>
              {c.description && <p className="mt-2 text-sm leading-6 text-(--fr-ink-2)">{c.description}</p>}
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
    <Band tone="alt" className="fr-section">
      <Wrap>
        {content?.headline && <SectionHead align="center" title={content.headline} />}
        <ul className="fr-stats" style={{ ["--n" as string]: stats.length }}>
          {stats.map((s, i) => (
            <li key={i} className="fr-reveal min-w-0" style={delay(i)}>
              <span className="fr-stat-value">{s.value}</span>
              <span className="mt-3 block text-sm text-(--fr-ink-2)">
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
    <Band tone="alt" className="fr-section">
      <Wrap>
        <SectionHead align="center" title={content?.headline || st("قالوا عننا")} />
      </Wrap>
      <ul className="fr-voices" data-n={Math.min(items.length, 3)}>
        {items.map((t, i) => (
          <li key={i} className="fr-voice fr-reveal" style={delay(Math.min(i, 4))}>
            {t.rating ? <Rating value={t.rating} /> : null}
            <blockquote className="fr-voice-text">{t.text}</blockquote>
            <figcaption className="fr-voice-by">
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
    <Band className="fr-section">
      <Wrap>
        <div className={cn("fr-reveal mx-auto", width, align)} style={bg ? { background: bg, padding: "clamp(2rem, 5vw, 4.5rem)", color: ink, borderRadius: "var(--fr-r)" } : undefined}>
          {content.heading && (
            <h2 className="fr-h1 text-balance" style={ink ? { color: ink } : undefined}>
              {content.heading}
            </h2>
          )}
          {content.paragraph && (
            <p className={cn("fr-lead mt-5 whitespace-pre-line", align === "text-center" && "mx-auto")} style={ink ? { color: ink, opacity: 0.82 } : undefined}>
              {content.paragraph}
            </p>
          )}
        </div>
      </Wrap>
    </Band>
  );
}

/** The Studio "custom banner": a full-bleed photo with the copy where the
 *  merchant aligned it and the overlay strength they chose. */
export function MediaBanner({ content, storeSlug, dir }: { content?: HeroBannerSettings; storeSlug: string; dir: "rtl" | "ltr" }) {
  if (!content?.backgroundImage && !content?.headline) return null;
  const a = content.textAlign ?? "center";
  const atStart = (a === "right") === (dir === "rtl");
  const align = a === "center" ? "items-center text-center" : atStart ? "items-start text-start" : "items-end text-end";
  const href = content.buttonLink?.trim() || buildStoreUrl(storeSlug, "/products");
  const image = !!content.backgroundImage;
  return (
    <section className="fr-banner" data-under data-media={image} data-tone={image ? undefined : "ink"}>
      {image && <Image src={content.backgroundImage!} alt="" fill sizes="100vw" className="fr-banner-img object-cover" />}
      {image && <span aria-hidden className="absolute inset-0 bg-black" style={{ opacity: (content.overlayOpacity ?? 40) / 100 }} />}
      <div className={cn("fr-wrap relative flex h-full flex-col justify-center gap-4", align)}>
        {content.headline && <h2 className="fr-h1 fr-reveal max-w-[22ch] text-balance">{content.headline}</h2>}
        {content.subheadline && (
          <p className="fr-lead fr-reveal max-w-xl" style={delay(1)}>
            {content.subheadline}
          </p>
        )}
        <div className="fr-reveal mt-4" style={delay(2)}>
          <Link href={href} className={btn({ variant: image ? "ghost-light" : "light", size: "sm" })}>
            {content.buttonText || st("تسوّق دلوقتي")}
          </Link>
        </div>
      </div>
    </section>
  );
}

function collectionHref(storeSlug: string, link?: string) {
  const v = link?.trim();
  if (!v) return buildStoreUrl(storeSlug, "/products");
  if (/^https?:\/\//.test(v) || v.startsWith("/")) return v;
  return buildStoreUrl(storeSlug, `/categories/${v}`);
}

/** Campaign halves: two collections side by side edge to edge, each title
 *  centered over its photo with a light pill (three or four make a mosaic).
 *  The Studio has no editor for this section, so it falls back to the
 *  store's own collections and works as soon as it's on. */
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
    <section aria-label={content?.headline || st("المجموعات")} className="fr-collections-band">
      {content?.headline && (
        <Wrap>
          <SectionHead title={content.headline} />
        </Wrap>
      )}
      <ul className="fr-collections" data-n={items.length}>
        {items.map((c, i) => (
          <li key={i} className="min-w-0">
            <Link href={collectionHref(storeSlug, c.link)} className="fr-collection group" data-media={!!c.image}>
              {c.image ? <Image src={c.image} alt="" fill sizes={items.length === 2 ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 100vw, 40vw"} className="fr-zoom object-cover" /> : <CategoryArt name={c.name} image={null} sizes="40vw" />}
              {c.image && <span aria-hidden className="fr-shade fr-shade--flat" />}
              <span className="fr-collection-copy">
                <span className="fr-collection-name fr-reveal">{c.name}</span>
                <span className={btn({ variant: c.image ? "light" : "solid", size: "sm", className: "fr-reveal" })} style={delay(1)}>
                  {st("تسوّق {0}", c.name)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The house story like a journal page: the words on the start, the
 *  merchant's photo on the end under an arched top (or the store's initial
 *  on a stone arch). Falls back to the store's own description. */
export function AboutBrand({ content, storeName, storeSlug, description }: { content?: AboutBrandContent; storeName: string; storeSlug: string; description: string | null }) {
  const text = content?.text?.trim() || description?.trim();
  if (!text && !content?.headline?.trim()) return null;
  const href = content?.ctaLink?.trim() || buildStoreUrl(storeSlug, "/about");
  return (
    <Band className="fr-section">
      <Wrap className="fr-story">
        <div className="fr-story-art fr-reveal">
          {content?.image ? (
            <span className="fr-arch block size-full">
              <Image src={content.image} alt="" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
            </span>
          ) : (
            <span aria-hidden className="fr-story-monogram">
              {[...storeName.trim()][0]}
            </span>
          )}
        </div>
        <div className="fr-story-copy">
          <Kicker className="fr-reveal">{st("حكايتنا")}</Kicker>
          <h2 className="fr-h1 fr-reveal mt-3 text-balance" style={delay(1)}>
            {content?.headline || st("عن {0}", storeName)}
          </h2>
          {text && (
            <p className="fr-statement fr-reveal mt-5 whitespace-pre-line" style={delay(2)}>
              {text}
            </p>
          )}
          <div className="fr-reveal mt-8" style={delay(3)}>
            <Link href={href} className={btn({ size: "sm" })}>
              {content?.ctaText || st("اعرف حكايتنا")}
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
    <Band className="fr-section fr-section--lined">
      <Wrap className="fr-join">
        <h2 className="fr-h2 fr-reveal text-balance">{content?.headline || st("الهدايا الجديدة توصلك الأول")}</h2>
        <p className="fr-lead fr-reveal mx-auto mt-4 max-w-xl text-balance" style={delay(1)}>
          {content?.subheadline || st("أول ما تنزل هدايا جديدة أو عرض لمناسبة، هنبعتلك.")}
        </p>
        <div className="fr-reveal mt-7" style={delay(2)}>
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
