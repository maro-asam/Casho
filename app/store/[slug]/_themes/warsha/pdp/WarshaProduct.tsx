import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MessageCircle, PackageCheck, Timer, Truck } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";

import type { ProductViewProps, ReviewData } from "../../types";
import { WriteReview, type ReviewSkin } from "../../shared/reviews/WriteReview";
import { whatsappHref } from "../../shared/social";
import { askAboutMessage, waWith } from "../lib/warsha";
import BuyForm from "../product/BuyForm";
import ProductCard from "../product/ProductCard";
import Rail from "../product/Rail";
import RecentlyViewed, { TrackView } from "../sections/RecentlyViewed";
import { Band, Crumbs, Kicker, Price, Rating, SectionHead, StockLine, Wrap, days, num, optionLabel, btn } from "../ui";
import Arrival from "./Arrival";
import Gallery from "./Gallery";
import InfoTabs from "./InfoTabs";
import SpecSheet, { type Spec } from "./SpecSheet";
import FitCheck from "../fit/FitCheck";
import PartNumber from "../fit/PartNumber";
import { readFitment } from "@/lib/products/fitment";
import { policyPath } from "@/lib/store-policies";
import { formatPrice, st, storeIntlLocale } from "@/lib/i18n/storefront";

function Reviews({ reviews }: { reviews: ReviewData[] }) {
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const dist = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
      <div className="h-fit text-center lg:text-start">
        <p className="ws-stat-value leading-none">{avg.toFixed(1)}</p>
        <Rating value={avg} size="md" className="mt-3" />
        <p className="mt-1 text-sm text-(--ws-ink-2)">{st("من {0} تقييم", num(reviews.length))}</p>
        <ul className="mt-6 space-y-2.5">
          {dist.map(({ star, count }) => (
            <li key={star} className="flex items-center gap-3 text-xs text-(--ws-ink-2)">
              <span className="ws-num w-3">{num(star)}</span>
              <span className="relative h-px flex-1 bg-(--ws-line)">
                <span className="absolute inset-y-[-1px] start-0 bg-(--ws-ink)" style={{ width: `${(count / reviews.length) * 100}%` }} />
              </span>
              <span className="ws-num w-6 text-end">{num(count)}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {reviews.slice(0, 8).map((r) => (
          <li key={r.id} className="ws-review">
            <div className="flex items-center justify-between gap-3">
              <Rating value={r.rating} />
              <time className="text-xs text-(--ws-ink-2)" dateTime={new Date(r.reviewDate).toISOString()}>
                {new Date(r.reviewDate).toLocaleDateString(storeIntlLocale(), { year: "numeric", month: "long", day: "numeric" })}
              </time>
            </div>
            {r.title && <p className="ws-h4 mt-3">{r.title}</p>}
            <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-7">{r.content}</p>
            <div className="mt-4 flex items-center gap-2.5">
              <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-(--ws-alt) text-xs text-(--ws-ink)">
                {r.customerAvatar ? <Image src={r.customerAvatar} alt="" fill sizes="32px" className="object-cover" /> : [...r.customerName][0]}
              </span>
              <span className="text-sm text-(--ws-ink)">{r.customerName}</span>
              {r.verifiedPurchase && (
                <span className="inline-flex items-center gap-1 text-xs text-(--ws-ok)">
                  <BadgeCheck className="size-3.5" />
                  {st("مشتري مؤكد")}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The shared "write a review" form, in this theme's fields, buttons and star color. */
const REVIEW_SKIN: ReviewSkin = {
  label: "text-sm text-(--ws-ink)",
  field: "ws-field",
  button: btn({ size: "lg" }),
  secondary: btn({ variant: "outline" }),
  panel: "ws-panel p-5 sm:p-7",
  ok: "var(--ws-ok)",
  bad: "var(--ws-error)",
  star: "var(--ws-ink)",
};

export default function WarshaProduct({ store, product, reviews, acceptsReviews, related, shipping, whatsapp }: ProductViewProps) {
  const inStock = product.stock > 0;
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const categoryHref = buildStoreUrl(store.slug, `/categories/${product.category.slug}`);
  const cheapest = shipping.length ? shipping.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const fastest = shipping.filter((s) => s.estimatedDays).sort((a, b) => (a.estimatedDays ?? 99) - (b.estimatedDays ?? 99))[0];
  const slowest = shipping.filter((s) => s.estimatedDays).sort((a, b) => (b.estimatedDays ?? 0) - (a.estimatedDays ?? 0))[0];
  const description = product.description?.trim();
  const wa = whatsappHref(whatsapp);
  const { fits, universal, rest } = readFitment(product.attributes);

  const specs = [
    product.brand ? { label: st("البراند"), value: product.brand } : null,
    product.sku ? { label: st("كود المنتج"), value: product.sku, ltr: true } : null,
    ...rest.map((a) => ({ label: a.key, value: a.value })),
    product.colors.length ? { label: optionLabel("color", product.colors), value: product.colors.join("، ") } : null,
    product.sizes.length ? { label: st("المقاسات"), value: product.sizes.join("، ") } : null,
    product.weight ? { label: st("الوزن"), value: st("{0} كجم", num(product.weight)) } : null,
    {
      label: st("القسم"),
      value: (
        <Link href={categoryHref} className="ws-link">
          <span className="ws-underline">{product.category.name}</span>
        </Link>
      ),
    },
  ].filter(Boolean) as Spec[];

  // Service facts from the store's real shipping methods only.
  const assurances = [
    cheapest && { Icon: Truck, title: cheapest.price === 0 ? st("توصيل مجاني") : st("التوصيل من {0}", formatPrice(cheapest.price / 100)), note: cheapest.name },
    fastest?.estimatedDays && { Icon: Timer, title: st("توصلك خلال {0}", days(fastest.estimatedDays)), note: fastest.name },
    inStock && { Icon: PackageCheck, title: st("المتجر بيأكد معاك قبل الشحن"), note: st("تقدر تسأل عن أي تفصيلة قبل ما توصلك") },
  ].filter(Boolean) as { Icon: typeof Truck; title: string; note: string }[];

  return (
    <div className="ws-pdp">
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

        <div className="ws-pdp-grid">
          <div className="min-w-0">
            <Gallery images={product.gallery} name={product.name} />
          </div>

          <div className="ws-pdp-info">
            <div className="lg:sticky lg:top-[calc(var(--ws-head-h)+1.5rem)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Kicker>{product.brand || product.category.name}</Kicker>
                {product.sku && <PartNumber code={product.sku} />}
              </div>
              <h1 className="ws-pdp-title mt-2 text-balance">{product.name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Price price={product.price} compareAt={product.compareAtPrice} size="lg" />
                {reviews.length > 0 && (
                  <a href="#reviews" className="inline-flex min-h-8 items-center hover:underline">
                    <Rating value={avg} count={reviews.length} />
                  </a>
                )}
              </div>
              {description && <p className="ws-pdp-lead">{description.split(/\n\s*\n/)[0]}</p>}
              <StockLine stock={product.stock} count className="mt-5" />
              {inStock && product.stock <= 5 && (
                <div className="ws-stockmeter" aria-hidden>
                  <span style={{ width: `${Math.max(12, (product.stock / 5) * 100)}%` }} />
                </div>
              )}
              {fastest?.estimatedDays && <Arrival minDays={fastest.estimatedDays} maxDays={slowest?.estimatedDays ?? fastest.estimatedDays} />}
              <FitCheck storeSlug={store.slug} productName={product.name} fits={fits} universal={universal} waHref={wa} />
              <div className="mb-6" />

              <BuyForm
                storeSlug={store.slug}
                storeName={store.name}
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
                  wholesaleOptions: product.wholesaleOptions,
                }}
              />

              {product.type === "BUNDLE" && product.bundleItems && product.bundleItems.length > 0 && (
                <div className="mt-8">
                  <p className="ws-opt-legend mb-3">{st("القطع في الطقم")}</p>
                  <ul className="ws-group">
                    {product.bundleItems.map((item, i) => (
                      <li key={i} className="ws-row">
                        {item.image && (
                          <span className="ws-plate relative size-12 shrink-0 overflow-hidden">
                            <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-(--ws-ink)">{item.productName}</span>
                        <span className="ws-num text-sm text-(--ws-ink-2)">× {num(item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {assurances.length > 0 && (
                <ul className="ws-assure">
                  {assurances.map(({ Icon, title, note }) => (
                    <li key={title}>
                      <Icon aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm text-(--ws-ink)">{title}</span>
                        <span className="block text-xs text-(--ws-ink-2)">{note}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {wa && (
                <a href={waWith(wa, askAboutMessage(product.name))} target="_blank" rel="noopener noreferrer" className="ws-ask">
                  <MessageCircle aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-(--ws-ink)">{st("مش متأكد؟ اسألنا قبل ما تطلب")}</span>
                    <span className="block text-xs text-(--ws-ink-2)">{st("ابعت صورة أو كود اللي معاك على واتساب.")}</span>
                  </span>
                </a>
              )}

              <InfoTabs
                tabs={[
                  // One paragraph already leads the page; the tab is for longer text.
                  description && /\n\s*\n/.test(description) && {
                    id: "desc",
                    title: st("الوصف"),
                    body: <p className="whitespace-pre-line text-[0.9375rem] leading-8 text-(--ws-ink-2)">{description}</p>,
                  },
                  shipping.length > 0 && {
                    id: "ship",
                    title: st("الشحن والاستبدال"),
                    body: (
                      <>
                        <ul className="space-y-2.5 text-sm">
                          {shipping.map((s) => (
                            <li key={s.id} className="flex flex-wrap justify-between gap-x-4">
                              <span className="text-(--ws-ink)">
                                {s.name}
                                {s.estimatedDays ? <span className="text-(--ws-ink-2)">{" "}{st("· خلال {0}", days(s.estimatedDays))}</span> : null}
                              </span>
                              <span className="ws-num">{s.price === 0 ? st("مجاني") : formatPrice(s.price / 100)}</span>
                            </li>
                          ))}
                        </ul>
                        <Link href={buildStoreUrl(store.slug, policyPath("returns"))} className="ws-link mt-4 text-sm">
                          <span className="ws-underline">{st("سياسة الاستبدال والاسترجاع")}</span>
                        </Link>
                      </>
                    ),
                  },
                ].filter((t) => !!t) as { id: string; title: string; body: React.ReactNode }[]}
              />
            </div>
          </div>
        </div>
      </Wrap>

      <SpecSheet specs={specs} fits={fits} universal={universal} />

      {(reviews.length > 0 || acceptsReviews) && (
        <Band tone="alt" id="reviews" className="ws-section mt-(--ws-section) scroll-mt-28">
          <Wrap>
            <SectionHead align="center" title={st("آراء اللي اشتروه")} />
            {reviews.length > 0 && <Reviews reviews={reviews} />}
            {acceptsReviews && <WriteReview storeSlug={store.slug} productId={product.id} skin={REVIEW_SKIN} first={reviews.length === 0} className={reviews.length > 0 ? "mt-10" : undefined} />}
          </Wrap>
        </Band>
      )}

      {related.length > 0 && (
        <Band className="ws-section">
          <Rail label={st("قطع مشابهة")} title={st("ممكن تعجبك كمان")} href={categoryHref} linkLabel={st("كل القسم")} listClassName="ws-shelf--cards">
            {related.slice(0, 12).map((p, i) => (
              <li key={p.id} className="min-w-0">
                <ProductCard product={p} storeSlug={store.slug} index={i} sizes="(max-width: 768px) 62vw, 19rem" />
              </li>
            ))}
          </Rail>
        </Band>
      )}
      <RecentlyViewed storeSlug={store.slug} excludeId={product.id} />
    </div>
  );
}
