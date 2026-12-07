import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Check, ChevronDown, Clock3, Download, Layers, MessageCircle, PackageCheck, RefreshCw, ShieldCheck, Timer, Truck } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { ProductViewProps, ReviewData } from "../../types";
import { WriteReview, type ReviewSkin } from "../../shared/reviews/WriteReview";
import { whatsappHref } from "../../shared/social";
import { readService, type ServiceProfile } from "../lib/service";
import { askAboutMessage, waWith } from "../lib/wa";
import BuyForm from "../product/BuyForm";
import ProductCard from "../product/ProductCard";
import Rail from "../product/Rail";
import RecentlyViewed, { TrackView } from "../sections/RecentlyViewed";
import { Band, Crumbs, FileChips, FrameLabel, Price, Rating, SectionHead, StockLine, Wrap, days, num, num2, optionLabel, revisionsLabel, btn } from "../ui";
import Gallery from "./Gallery";
import { formatPrice, lazyStoreIntl, st, storeIntlLocale } from "@/lib/i18n/storefront";

const nf1 = lazyStoreIntl.number({ maximumFractionDigits: 1 });

/** Reviews as comments pinned on the canvas: an avatar pin, the name, the stars. */
function Reviews({ reviews }: { reviews: ReviewData[] }) {
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const dist = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
      <div className="ms-panel h-fit p-5">
        <p className="ms-stat-value leading-none">{nf1.format(avg)}</p>
        <Rating value={avg} size="md" className="mt-3" />
        <p className="mt-1 text-sm text-(--ms-ink-2)">{st("من {0} تقييم", num(reviews.length))}</p>
        <ul className="mt-6 space-y-2.5">
          {dist.map(({ star, count }) => (
            <li key={star} className="flex items-center gap-3 text-xs text-(--ms-ink-2)">
              <span className="ms-num w-3">{num(star)}</span>
              <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-(--ms-fill)">
                <span className="absolute inset-y-0 start-0 rounded-full bg-(--ms-sel)" style={{ width: `${(count / reviews.length) * 100}%` }} />
              </span>
              <span className="ms-num w-6 text-end">{num(count)}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="ms-comments">
        {reviews.slice(0, 8).map((r) => (
          <li key={r.id} className="ms-comment">
            <span className="ms-comment-pin" aria-hidden>
              {r.customerAvatar ? <Image src={r.customerAvatar} alt="" fill sizes="36px" className="object-cover" /> : [...r.customerName][0]}
            </span>
            <div className="ms-comment-bubble">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="text-sm font-semibold text-(--ms-ink)">{r.customerName}</span>
                <time className="ms-mono text-[0.6875rem] text-(--ms-ink-3)" dateTime={new Date(r.reviewDate).toISOString()}>
                  {new Date(r.reviewDate).toLocaleDateString(storeIntlLocale(), { year: "numeric", month: "short", day: "numeric" })}
                </time>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Rating value={r.rating} />
                {r.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-xs text-(--ms-ok)">
                    <BadgeCheck className="size-3.5" />
                    {st("مشتري مؤكد")}
                  </span>
                )}
              </div>
              {r.title && <p className="ms-h4 mt-3">{r.title}</p>}
              <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-7">{r.content}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Fold({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="ms-details ms-fold" open={open}>
      <summary>
        <span>{title}</span>
        <ChevronDown className="ms-chev" />
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}

/** The inspector's "service" section: what the merchant's details promise,
 *  as property fields. Only what's there. */
function ServiceProps({ profile }: { profile: ServiceProfile }) {
  const rows = [
    profile.delivery && { icon: <Clock3 />, label: st("مدة التسليم"), value: profile.delivery.count ? days(profile.delivery.count) : profile.delivery.label },
    profile.revisions && { icon: <RefreshCw />, label: st("التعديلات"), value: revisionsLabel(profile.revisions) },
    profile.concepts && { icon: <Layers />, label: st("المقترحات"), value: profile.concepts.count ? num(profile.concepts.count) : profile.concepts.label },
    profile.license && { icon: <ShieldCheck />, label: st("الترخيص"), value: profile.license },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; value: string }[];
  if (rows.length === 0 && profile.formats.length === 0) return null;
  return (
    <section className="ms-insp-sec">
      <h2 className="ms-insp-title">{profile.isService ? st("الخدمة") : st("الملفات")}</h2>
      {rows.length > 0 && (
        <dl className="ms-props">
          {rows.map((r) => (
            <div key={r.label} className="ms-prop">
              <dt>
                {r.icon}
                {r.label}
              </dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {profile.formats.length > 0 && (
        <div className="ms-insp-files">
          {rows.length > 0 && <p className="ms-insp-sub">{st("الملفات اللي بتستلمها")}</p>}
          <FileChips formats={profile.formats} max={10} />
        </div>
      )}
    </section>
  );
}

/** How the order goes, with this product's own numbers: a motion timeline
 *  with a keyframe per step. Services only. */
function Timeline({ profile, digital }: { profile: ServiceProfile; digital: boolean }) {
  const steps = [
    { title: st("تطلب وتبعت فكرتك"), note: st("اسم البراند وفكرة سريعة مع الطلب، وبنكمّل التفاصيل معاك واتساب.") },
    {
      title: profile.concepts?.count ? st("{0} مقترحات أولية", num(profile.concepts.count)) : st("أول مقترح"),
      note: profile.delivery?.count ? st("بتوصلك خلال {0} من تأكيد الطلب.", days(profile.delivery.count)) : st("بنبدأ أول ما نأكد الطلب معاك."),
    },
    { title: profile.revisions ? revisionsLabel(profile.revisions) : st("تعديلات"), note: st("تختار اتجاه ونظبطه لحد ما يبقى زي ما تحب.") },
    {
      title: st("تستلم ملفاتك"),
      note: profile.formats.length ? st("بصيغ {0}{1}.", profile.formats.slice(0, 4).join(" · "), digital ? st("، على صفحة طلبك") : "") : digital ? st("على صفحة طلبك، جاهزة للتحميل.") : st("جاهزة للطباعة والنشر."),
    },
  ];
  return (
    <section className="ms-timeline" aria-label={st("خطوات الطلب")}>
      <div className="ms-timeline-ruler" aria-hidden />
      <ol>
        {steps.map((s, i) => (
          <li key={i} className="ms-reveal" style={{ ["--d" as string]: i }}>
            <span className="ms-key" aria-hidden />
            <span className="ms-timeline-n ms-mono">{num2(i + 1)}</span>
            <p className="ms-h4 mt-2">{s.title}</p>
            <p className="mt-1.5 text-sm leading-6 text-(--ms-ink-2)">{s.note}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The shared "write a review" form, in this theme's fields, buttons and star color. */
const REVIEW_SKIN: ReviewSkin = {
  label: "text-sm text-(--ms-ink)",
  field: "ms-field",
  button: btn({ size: "lg" }),
  secondary: btn({ variant: "outline" }),
  panel: "ms-panel p-5 sm:p-7",
  ok: "var(--ms-ok)",
  bad: "var(--ms-error)",
  star: "var(--ms-star)",
};

export default function MarsamProduct({ store, product, reviews, acceptsReviews, related, shipping, whatsapp }: ProductViewProps) {
  const inStock = product.stock > 0;
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const categoryHref = buildStoreUrl(store.slug, `/categories/${product.category.slug}`);
  const cheapest = shipping.length ? shipping.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const fastest = shipping.filter((s) => s.estimatedDays).sort((a, b) => (a.estimatedDays ?? 99) - (b.estimatedDays ?? 99))[0];
  const profile = readService(product.attributes);
  const story = product.description?.trim();
  const wa = whatsappHref(whatsapp);
  const digital = product.isDigital;

  const specs = [
    { label: st("القسم"), value: product.category.name, href: categoryHref },
    product.brand ? { label: st("البراند"), value: product.brand } : null,
    profile.tools.length ? { label: st("البرامج"), value: profile.tools.join("، ") } : null,
    product.colors.length ? { label: optionLabel("color", product.colors), value: product.colors.join("، ") } : null,
    product.sizes.length ? { label: optionLabel("size", product.sizes), value: product.sizes.join("، ") } : null,
    ...profile.rest.map((a) => ({ label: a.key, value: a.value })),
    product.sku ? { label: st("الكود"), value: product.sku, ltr: true } : null,
  ].filter(Boolean) as { label: string; value: string; href?: string; ltr?: boolean }[];

  // What happens after ordering, from real facts only: digital hand-over, or the store's shipping.
  const assurances = digital
    ? [
        { Icon: Download, title: profile.isService ? st("الملفات بتتسلّم رقمي") : st("تحميل فوري بعد الدفع"), note: st("بتلاقيها على صفحة طلبك أول ما الدفع يتأكد — من غير شحن.") },
        profile.isService && { Icon: MessageCircle, title: st("بنكمّل البريف معاك واتساب"), note: st("بعد الطلب بنكلمك على رقمك نتفق على التفاصيل.") },
      ]
    : [
        cheapest && { Icon: Truck, title: cheapest.price === 0 ? st("توصيل مجاني") : st("التوصيل من {0}", formatPrice(cheapest.price / 100)), note: cheapest.name },
        fastest?.estimatedDays && { Icon: Timer, title: st("توصلك خلال {0}", days(fastest.estimatedDays)), note: fastest.name },
        inStock && { Icon: PackageCheck, title: st("المتجر بيأكد معاك قبل الشحن"), note: st("تقدر تسأل عن أي تفصيلة قبل ما توصلك") },
      ];
  const facts = assurances.filter(Boolean) as { Icon: typeof Truck; title: string; note: string }[];

  return (
    <div className="ms-pdp">
      <TrackView storeSlug={store.slug} productId={product.id} />

      <Wrap>
        <Crumbs
          className="py-5"
          items={[
            { label: st("الرئيسية"), href: buildStoreUrl(store.slug) },
            { label: product.category.name, href: categoryHref },
            { label: product.name },
          ]}
        />

        <div className="ms-pdp-grid">
          <div className="min-w-0">
            <Gallery images={product.gallery} name={product.name} />
          </div>

          <aside className="ms-pdp-info">
            <div className="ms-inspector lg:sticky lg:top-[calc(var(--ms-head-h)+1.25rem)]">
              <div className="ms-insp-head">
                <FrameLabel>{!inStock ? st("خلص حاليًا") : product.brand || product.category.name}</FrameLabel>
                <h1 className="ms-h1 ms-pdp-title mt-3 text-balance">{product.name}</h1>
                {reviews.length > 0 && (
                  <a href="#reviews" className="mt-2 inline-flex min-h-8 items-center hover:underline">
                    <Rating value={avg} count={reviews.length} />
                  </a>
                )}
                <Price price={product.price} compareAt={product.compareAtPrice} size="xl" save className="mt-3" />
                <StockLine stock={product.stock} digital={digital} count className="mt-2" />
              </div>

              <ServiceProps profile={profile} />

              <section className="ms-insp-sec">
                <BuyForm
                  storeSlug={store.slug}
                  stickyBar
                  product={{
                    id: product.id,
                    name: product.name,
                    slug: product.slug,
                    price: product.price,
                    compareAtPrice: product.compareAtPrice,
                    stock: product.stock,
                    sizes: product.sizes,
                    colors: product.colors,
                    image: product.gallery[0] ?? null,
                    categoryName: product.category.name,
                    attributes: product.attributes,
                    description: product.description,
                    wholesaleOptions: product.wholesaleOptions,
                  }}
                />
              </section>

              {product.type === "BUNDLE" && product.bundleItems && product.bundleItems.length > 0 && (
                <section className="ms-insp-sec">
                  <h2 className="ms-insp-title">{st("جوّه الباقة")}</h2>
                  <ul className="ms-group">
                    {product.bundleItems.map((item, i) => (
                      <li key={i} className="ms-row">
                        {item.image && (
                          <span className="ms-plate relative size-12 shrink-0 overflow-hidden">
                            <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-(--ms-ink)">{item.productName}</span>
                        <span className="ms-num text-sm text-(--ms-ink-2)">× {num(item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {facts.length > 0 && (
                <ul className="ms-assure">
                  {facts.map(({ Icon, title, note }) => (
                    <li key={title}>
                      <Icon aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm text-(--ms-ink)">{title}</span>
                        <span className="block text-xs leading-5 text-(--ms-ink-2)">{note}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {wa && (
                <a href={waWith(wa, askAboutMessage(product.name))} target="_blank" rel="noopener noreferrer" className="ms-ask">
                  <MessageCircle aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-(--ms-ink)">{profile.isService ? st("عندك فكرة مختلفة أو سؤال؟") : st("عندك سؤال عن المنتج؟")}</span>
                    <span className="block text-xs text-(--ms-ink-2)">{st("اسأل على واتساب وهيرد عليك.")}</span>
                  </span>
                </a>
              )}
            </div>
          </aside>
        </div>
      </Wrap>

      {profile.isService && (
        <Wrap className="ms-pdp-steps">
          <Timeline profile={profile} digital={digital} />
        </Wrap>
      )}

      <Wrap className="ms-pdp-more">
        <div className="ms-pdp-cols">
          <div className="min-w-0">
            {story ? (
              <>
                <FrameLabel>{profile.isService ? st("عن الخدمة") : st("عن المنتج")}</FrameLabel>
                <p className="mt-4 whitespace-pre-line text-[1.0625rem] leading-8 text-(--ms-ink)">{story}</p>
              </>
            ) : null}
            {profile.includes.length > 0 && (
              <div className={story ? "mt-10" : undefined}>
                <FrameLabel>{st("بيشمل إيه")}</FrameLabel>
                <ul className="ms-includes mt-4">
                  {profile.includes.map((item, i) => (
                    <li key={i}>
                      <Check aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="min-w-0 border-t border-(--ms-line) lg:border-t-0">
            <Fold title={st("المواصفات")} open>
              <dl className="ms-specs">
                {specs.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd dir={s.ltr ? "ltr" : undefined}>
                      {s.href ? (
                        <Link href={s.href} className="ms-link">
                          <span className="ms-underline">{s.value}</span>
                        </Link>
                      ) : (
                        <span className={s.ltr ? "inline-block" : undefined}>{s.value}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </Fold>
            {!digital && shipping.length > 0 && (
              <Fold title={st("التوصيل")}>
                <ul className="space-y-2.5 text-sm">
                  {shipping.map((s) => (
                    <li key={s.id} className="flex flex-wrap justify-between gap-x-4">
                      <span className="text-(--ms-ink)">
                        {s.name}
                        {s.estimatedDays ? <span className="text-(--ms-ink-2)"> {st("· خلال {0}", days(s.estimatedDays))}</span> : null}
                      </span>
                      <span className="ms-num">{s.price === 0 ? st("مجاني") : formatPrice(s.price / 100)}</span>
                    </li>
                  ))}
                </ul>
              </Fold>
            )}
          </div>
        </div>
      </Wrap>

      {(reviews.length > 0 || acceptsReviews) && (
        <Band id="reviews" tone="dots" className="ms-section scroll-mt-28">
          <Wrap>
            <SectionHead kicker={st("تعليقات العملاء")} title={st("التقييمات")} />
            {reviews.length > 0 && <Reviews reviews={reviews} />}
            {acceptsReviews && <WriteReview storeSlug={store.slug} productId={product.id} skin={REVIEW_SKIN} first={reviews.length === 0} className={reviews.length > 0 ? "mt-10" : undefined} />}
          </Wrap>
        </Band>
      )}

      {related.length > 0 && (
        <Band className="ms-section">
          <Rail label={st("منتجات مشابهة")} kicker={st("من نفس القسم")} title={st("ممكن تعجبك كمان")} href={categoryHref} linkLabel={st("كل القسم")} listClassName="ms-shelf--cards">
            {related.slice(0, 12).map((p, i) => (
              <li key={p.id} className="min-w-0">
                <ProductCard product={p} storeSlug={store.slug} index={i} sizes="(max-width: 768px) 62vw, 18rem" />
              </li>
            ))}
          </Rail>
        </Band>
      )}
      <RecentlyViewed storeSlug={store.slug} excludeId={product.id} />
    </div>
  );
}
