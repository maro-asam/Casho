import Image from "next/image";
import Link from "next/link";
import { Asterisk, Component, MessageCircle } from "lucide-react";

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
import { startProjectMessage, waWith } from "../lib/wa";
import Rail from "../product/Rail";
import { Band, CategoryArt, Cursor, FrameLabel, Handles, Rating, SectionHead, TextLink, Wrap, btn, delay } from "../ui";
import { st } from "@/lib/i18n/storefront";

// Merchant-configured sections in Marsam's language — the design file. Each renders only the
// merchant's own content (or real store data), never placeholder claims.
// Empty ones return null and MarsamHome shows a Studio-only marker instead.

/** The ticker in the selection color: the merchant's lines divided by
 *  asterisks, drifting slowly when there's motion (two copies loop it). */
export function OfferStrip({ content }: { content?: OfferStripContent }) {
  const items = content?.items?.map((s) => s.trim()).filter(Boolean) ?? [];
  if (items.length === 0) return null;
  const row = (hidden?: boolean) => (
    <ul aria-hidden={hidden} className="ms-ticker-row">
      {items.map((t, i) => (
        <li key={i}>
          <span>{t}</span>
          <Asterisk aria-hidden className="ms-ticker-mark" />
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label={st("عروض المتجر")} className="ms-ticker">
      <div className="ms-ticker-track">
        {row()}
        {row(true)}
      </div>
    </section>
  );
}

/** Why us, as main components on the canvas: a dashed component outline,
 *  the component glyph and its name, the merchant's emoji in an icon frame. */
export function Promises({ content, storeName }: { content?: WhyChooseUsContent; storeName: string }) {
  const cards = content?.cards?.filter((c) => c.title?.trim()).slice(0, 4) ?? [];
  if (cards.length === 0) return null;
  return (
    <Band tone="dots" className="ms-section">
      <Wrap>
        <SectionHead kicker={st("ليه {0}", storeName)} index={5} title={content?.headline || st("ليه تشتغل معانا؟")} />
        <ul className="ms-promises" style={{ ["--n" as string]: cards.length }}>
          {cards.map((c, i) => (
            <li key={i} className="ms-promise ms-reveal" style={delay(i)}>
              <p className="ms-promise-name" aria-hidden>
                <Component />
                <span className="truncate">{c.title}</span>
              </p>
              <div className="ms-promise-body">
                <span aria-hidden className="ms-promise-icon">
                  {c.icon || "✦"}
                </span>
                <h3 className="ms-h4 mt-5">{c.title}</h3>
                {c.description && <p className="mt-2 text-sm leading-6 text-(--ms-ink-2)">{c.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Wrap>
    </Band>
  );
}

/** The merchant's numbers set huge on ink, each measured by a dimension
 *  line with its label in the middle — the redline of a spec sheet. */
export function Stats({ content }: { content?: SocialProofContent }) {
  const stats = content?.stats?.filter((s) => s.value?.trim()).slice(0, 4) ?? [];
  if (stats.length === 0) return null;
  return (
    <Band tone="ink" className="ms-section">
      <Wrap>
        {content?.headline && <SectionHead title={content.headline} />}
        <ul className="ms-stats" style={{ ["--n" as string]: stats.length }}>
          {stats.map((s, i) => (
            <li key={i} className="ms-reveal min-w-0" style={delay(i)}>
              <span className="ms-stat-value">{s.value}</span>
              <span className="ms-measure">
                <i aria-hidden />
                <span>
                  {s.icon && <span aria-hidden>{s.icon} </span>}
                  {s.label}
                </span>
                <i aria-hidden />
              </span>
            </li>
          ))}
        </ul>
      </Wrap>
    </Band>
  );
}

/** Customer words as comments pinned on the canvas: an avatar pin, the
 *  bubble with the words, the name and stars — a few tilted a hair, on a
 *  strip that slides. */
export function Testimonials({ content }: { content?: TestimonialsContent }) {
  const items = content?.items?.filter((t) => t.text?.trim()).slice(0, 12) ?? [];
  if (items.length === 0) return null;
  const title = content?.headline || st("بيقولوا إيه عن شغلنا");
  return (
    <Band tone="dots" className="ms-section">
      <Rail label={title} title={title} kicker={st("تعليقات العملاء")} listClassName="ms-shelf--notes">
        {items.map((t, i) => (
          <li key={i} className="min-w-0">
            <figure className="ms-note-card ms-reveal" style={delay(Math.min(i, 5))} data-i={i % 3}>
              <span className="ms-comment-pin" aria-hidden>
                {t.avatar ? <Image src={t.avatar} alt="" fill sizes="36px" className="object-cover" /> : [...t.name.trim()][0]}
              </span>
              <div className="ms-comment-bubble">
                <figcaption className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm font-semibold text-(--ms-ink)">{t.name}</span>
                  {t.rating ? <Rating value={t.rating} /> : null}
                </figcaption>
                <blockquote className="ms-note-text">{t.text}</blockquote>
              </div>
            </figure>
          </li>
        ))}
      </Rail>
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
    <Band className="ms-section">
      <Wrap>
        <div className={cn("ms-reveal mx-auto", width, align)} style={bg ? { background: bg, padding: "clamp(2rem, 5vw, 4.5rem)", color: ink, borderRadius: "var(--ms-r-lg)" } : undefined}>
          {content.heading && (
            <div className={cn("ms-textlayer", !bg && "ms-textlayer--sel")}>
              <h2 className="ms-h1 text-balance" style={ink ? { color: ink } : undefined}>
                {content.heading}
              </h2>
              {!bg && <Handles />}
            </div>
          )}
          {content.paragraph && (
            <p className={cn("ms-lead mt-5 whitespace-pre-line", align === "text-center" && "mx-auto")} style={ink ? { color: ink, opacity: 0.82 } : undefined}>
              {content.paragraph}
            </p>
          )}
        </div>
      </Wrap>
    </Band>
  );
}

/** The Studio "custom banner": a wide photo with the copy where the merchant
 *  aligned it and the overlay strength they chose. */
export function MediaBanner({ content, storeSlug, dir }: { content?: HeroBannerSettings; storeSlug: string; dir: "rtl" | "ltr" }) {
  if (!content?.backgroundImage && !content?.headline) return null;
  const a = content.textAlign ?? "center";
  const atStart = (a === "right") === (dir === "rtl");
  const align = a === "center" ? "items-center text-center" : atStart ? "items-start text-start" : "items-end text-end";
  const href = content.buttonLink?.trim() || buildStoreUrl(storeSlug, "/products");
  const image = !!content.backgroundImage;
  return (
    <section className="ms-section ms-section--tight">
      <Wrap>
        <p className="ms-card-frame" aria-hidden>
          <span className="ms-card-hash">#</span>
          <span className="truncate">{content.headline || st("بانر")}</span>
        </p>
        <div className="ms-banner" data-media={image} data-tone={image ? undefined : "ink"}>
          {image && <Image src={content.backgroundImage!} alt="" fill sizes="(max-width: 1400px) 100vw, 1400px" className="ms-banner-img object-cover" />}
          {image && <span aria-hidden className="absolute inset-0 bg-black" style={{ opacity: (content.overlayOpacity ?? 40) / 100 }} />}
          <div className={cn("relative flex h-full flex-col justify-center gap-4 p-[clamp(1.5rem,5vw,4.5rem)]", align)}>
            {content.headline && <h2 className="ms-display-lg ms-reveal max-w-[18ch] text-balance">{content.headline}</h2>}
            {content.subheadline && (
              <p className="ms-lead ms-reveal max-w-xl" style={delay(1)}>
                {content.subheadline}
              </p>
            )}
            <div className="ms-reveal mt-3" style={delay(2)}>
              <Link href={href} className={btn({ variant: image ? "light" : "accent", size: "lg" })}>
                {content.buttonText || st("تسوّق دلوقتي")}
              </Link>
            </div>
          </div>
        </div>
      </Wrap>
    </section>
  );
}

function collectionHref(storeSlug: string, link?: string) {
  const v = link?.trim();
  if (!v) return buildStoreUrl(storeSlug, "/products");
  if (/^https?:\/\//.test(v) || v.startsWith("/")) return v;
  return buildStoreUrl(storeSlug, `/categories/${v}`);
}

/** Collections as a moodboard: photos pinned at a slight tilt with a strip
 *  of tape and their name on a label. The Studio has no editor for this
 *  section, so it falls back to the store's sections. */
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
    <Band className="ms-section">
      <Wrap>
        <SectionHead kicker={st("مود بورد")} title={content?.headline || st("اكتشف أكتر")} />
        <ul className="ms-collections" data-n={items.length}>
          {items.map((c, i) => (
            <li key={i} className="ms-reveal min-w-0" style={delay(i)}>
              <Link href={collectionHref(storeSlug, c.link)} className="ms-collection group" data-media={!!c.image}>
                {c.image ? <Image src={c.image} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="ms-zoom object-cover" /> : <CategoryArt name={c.name} image={null} sizes="33vw" />}
                <span aria-hidden className="ms-tape" />
                <span className="ms-collection-label">
                  <span className="ms-display block truncate text-lg">{c.name}</span>
                  <span className="ms-link mt-1 text-xs">
                    <span className="ms-underline">{st("اكتشف")}</span>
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

/** The story as a case study: the merchant's photo (or the store's initial)
 *  as a frame with redline annotations — a spacing marker and a note pinned
 *  to it — and the words beside it. Falls back to the store's description. */
export function AboutBrand({ content, storeName, storeSlug, description }: { content?: AboutBrandContent; storeName: string; storeSlug: string; description: string | null }) {
  const text = content?.text?.trim() || description?.trim();
  if (!text && !content?.headline?.trim()) return null;
  const href = content?.ctaLink?.trim() || buildStoreUrl(storeSlug, "/about");
  return (
    <Band className="ms-section">
      <Wrap className="ms-story">
        <div className="ms-story-art ms-reveal">
          <p className="ms-card-frame" aria-hidden>
            <span className="ms-card-hash">#</span>
            <span className="truncate">{storeName}</span>
          </p>
          <span className="ms-story-frame">
            {content?.image ? (
              <Image src={content.image} alt="" fill sizes="(max-width: 1024px) 90vw, 40vw" className="object-cover" />
            ) : (
              <span aria-hidden className="ms-monogram absolute inset-0">
                {[...storeName.trim()][0]}
              </span>
            )}
            <Handles />
          </span>
          <span aria-hidden className="ms-redline ms-redline--x">
            <b>{st("المساحة")}</b>
          </span>
          <span aria-hidden className="ms-redline ms-redline--y" />
          <Cursor name={storeName} className="ms-story-cursor" />
        </div>
        <div className="ms-story-copy">
          <FrameLabel className="ms-reveal">{st("حكايتنا")}</FrameLabel>
          <h2 className="ms-h1 ms-reveal mt-3 text-balance" style={delay(1)}>
            {content?.headline || st("عن {0}", storeName)}
          </h2>
          {text && (
            <p className="ms-statement ms-reveal mt-6 whitespace-pre-line" style={delay(2)}>
              {text}
            </p>
          )}
          <div className="ms-reveal mt-8" style={delay(3)}>
            <TextLink href={href}>{content?.ctaText || st("اعرف أكتر عننا")}</TextLink>
          </div>
        </div>
      </Wrap>
    </Band>
  );
}

/** "Join" band. Casho has no newsletter inbox, so instead of a form that goes
 *  nowhere this hands the shopper to the store's WhatsApp (or contact page). */
export function JoinBand({ content, storeName, storeSlug, whatsappHref }: { content?: NewsletterContent; storeName: string; storeSlug: string; whatsappHref: string | null }) {
  const href = whatsappHref ? waWith(whatsappHref, startProjectMessage(storeName)) : buildStoreUrl(storeSlug, "/contact");
  const body = (
    <>
      {whatsappHref && <MessageCircle />}
      {content?.ctaText || (whatsappHref ? st("ابعتلنا على واتساب") : st("تواصل معانا"))}
    </>
  );
  return (
    <Band tone="ink" className="ms-section ms-join">
      <Cursor name={storeName} className="ms-join-cursor" />
      <Cursor name={st("أنت")} tone="pink" className="ms-join-cursor2" />
      <Wrap className="ms-join-inner">
        <div>
          <FrameLabel className="ms-reveal">{st("يلا نشتغل")}</FrameLabel>
          <h2 className="ms-display-join ms-reveal mt-3 text-balance" style={delay(1)}>
            {content?.headline || st("عندك فكرة؟ خلّينا نرسمها.")}
          </h2>
          <p className="ms-lead ms-reveal mt-5 max-w-xl text-balance" style={delay(2)}>
            {content?.subheadline || st("ابعتلنا فكرتك، ونرجعلك بخطة وسعر في نفس اليوم.")}
          </p>
        </div>
        <div className="ms-reveal" style={delay(3)}>
          {whatsappHref ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className={btn({ variant: "accent", size: "lg" })}>
              {body}
            </a>
          ) : (
            <Link href={href} className={btn({ variant: "accent", size: "lg" })}>
              {body}
            </Link>
          )}
        </div>
      </Wrap>
    </Band>
  );
}
