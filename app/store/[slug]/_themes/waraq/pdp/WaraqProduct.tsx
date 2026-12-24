import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, ChevronDown, MessageCircle, PackageCheck, Timer, Truck } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";

import type { ProductViewProps, ReviewData } from "../../types";
import { WriteReview, type ReviewSkin } from "../../shared/reviews/WriteReview";
import { whatsappHref } from "../../shared/social";
import { askAboutMessage, waWith } from "../lib/waraq";
import BuyForm from "../product/BuyForm";
import ProductCard from "../product/ProductCard";
import Rail from "../product/Rail";
import RecentlyViewed, { TrackView } from "../sections/RecentlyViewed";
import { Band, Crumbs, Kicker, Price, Rating, SectionHead, StockLine, Wrap, days, num, optionLabel, btn } from "../ui";
import Gallery from "./Gallery";
import BookCard from "./BookCard";
import { readBookFacts } from "@/lib/products/books";
import { policyPath } from "@/lib/store-policies";
import { formatPrice, st, storeIntlLocale } from "@/lib/i18n/storefront";

// What comes with the piece, as the merchant typed it under «خصائص مخصصة».
const CARE = /(محتو|يحتوي|يشمل|مكون|جوه|داخل|contents?|includes?|inside|what's in)/i;

function Reviews({ reviews }: { reviews: ReviewData[] }) {
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const dist = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
      <div className="h-fit text-center lg:text-start">
        <p className="wq-stat-value leading-none">{avg.toFixed(1)}</p>
        <Rating value={avg} size="md" className="mt-3" />
        <p className="mt-1 text-sm text-(--wq-ink-2)">{st("من {0} تقييم", num(reviews.length))}</p>
        <ul className="mt-6 space-y-2.5">
          {dist.map(({ star, count }) => (
            <li key={star} className="flex items-center gap-3 text-xs text-(--wq-ink-2)">
              <span className="wq-num w-3">{num(star)}</span>
              <span className="relative h-px flex-1 bg-(--wq-line)">
                <span className="absolute inset-y-[-1px] start-0 bg-(--wq-star)" style={{ width: `${(count / reviews.length) * 100}%` }} />
              </span>
              <span className="wq-num w-6 text-end">{num(count)}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {reviews.slice(0, 8).map((r) => (
          <li key={r.id} className="wq-review">
            <div className="flex items-center justify-between gap-3">
              <Rating value={r.rating} />
              <time className="text-xs text-(--wq-ink-2)" dateTime={new Date(r.reviewDate).toISOString()}>
                {new Date(r.reviewDate).toLocaleDateString(storeIntlLocale(), { year: "numeric", month: "long", day: "numeric" })}
              </time>
            </div>
            {r.title && <p className="wq-h4 mt-3">{r.title}</p>}
            <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-7">{r.content}</p>
            <div className="mt-4 flex items-center gap-2.5">
              <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-(--wq-alt) text-xs text-(--wq-ink)">
                {r.customerAvatar ? <Image src={r.customerAvatar} alt="" fill sizes="32px" className="object-cover" /> : [...r.customerName][0]}
              </span>
              <span className="text-sm text-(--wq-ink)">{r.customerName}</span>
              {r.verifiedPurchase && (
                <span className="inline-flex items-center gap-1 text-xs text-(--wq-ok)">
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

function Fold({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="wq-details wq-fold" open={open}>
      <summary>
        <span>{title}</span>
        <ChevronDown className="wq-chev" />
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}

/** The shared "write a review" form, in this theme's fields, buttons and star color. */
const REVIEW_SKIN: ReviewSkin = {
  label: "text-sm text-(--wq-ink)",
  field: "wq-field",
  button: btn({ size: "lg" }),
  secondary: btn({ variant: "outline" }),
  panel: "wq-panel p-5 sm:p-7",
  ok: "var(--wq-ok)",
  bad: "var(--wq-error)",
  star: "var(--wq-star)",
};

export default function WaraqProduct({ store, product, reviews, acceptsReviews, related, shipping, whatsapp }: ProductViewProps) {
  const inStock = product.stock > 0;
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const categoryHref = buildStoreUrl(store.slug, `/categories/${product.category.slug}`);
  const cheapest = shipping.length ? shipping.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const fastest = shipping.filter((s) => s.estimatedDays).sort((a, b) => (a.estimatedDays ?? 99) - (b.estimatedDays ?? 99))[0];
  const description = product.description?.trim();
  const wa = whatsappHref(whatsapp);
  // A book's facts (author, publisher, pages…) go to the book card. Its rows
  // stay in the details too, marked `book`: CSS shows them there only when the
  // merchant turned the book look off (Studio `layout.books` → data-books="off").
  const book = readBookFacts(product.attributes);
  const used = new Set(book.isBook ? book.usedKeys : []);
  const care = product.attributes.filter((a) => CARE.test(a.key) && !used.has(a.key));
  const other = product.attributes.filter((a) => !CARE.test(a.key));

  const specs = [
    { label: st("القسم"), value: product.category.name, href: categoryHref },
    product.brand ? { label: st("البراند"), value: product.brand } : null,
    ...other.map((a) => ({ label: a.key, value: a.value, book: used.has(a.key) })),
    product.colors.length ? { label: optionLabel("color", product.colors), value: product.colors.join("، ") } : null,
    product.sizes.length ? { label: st("المقاسات"), value: product.sizes.join("، ") } : null,
    product.sku ? { label: st("كود المنتج"), value: product.sku, ltr: true } : null,
  ].filter(Boolean) as { label: string; value: string; href?: string; ltr?: boolean; book?: boolean }[];

  // Service facts from the store's real shipping methods only.
  const assurances = [
    cheapest && { Icon: Truck, title: cheapest.price === 0 ? st("توصيل مجاني") : st("التوصيل من {0}", formatPrice(cheapest.price / 100)), note: cheapest.name },
    fastest?.estimatedDays && { Icon: Timer, title: st("توصلك خلال {0}", days(fastest.estimatedDays)), note: fastest.name },
    inStock && { Icon: PackageCheck, title: st("المتجر بيأكد معاك قبل الشحن"), note: st("تقدر تسأل عن أي تفصيلة قبل ما توصلك") },
  ].filter(Boolean) as { Icon: typeof Truck; title: string; note: string }[];

  return (
    <div className="wq-pdp">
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

        <div className="wq-pdp-grid">
          <div className="min-w-0">
            <Gallery images={product.gallery} name={product.name} />
          </div>

          <div className="wq-pdp-info">
            <div className="lg:sticky lg:top-[calc(var(--wq-head-h)+1.5rem)]">
              <Kicker>{product.brand || product.category.name}</Kicker>
              <h1 className="wq-pdp-title mt-2 text-balance">{product.name}</h1>
              {book.isBook && book.author && <p className="wq-pdp-author wq-bookonly">{st("تأليف {0}", book.author)}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Price price={product.price} compareAt={product.compareAtPrice} size="lg" />
                {reviews.length > 0 && (
                  <a href="#reviews" className="inline-flex min-h-8 items-center hover:underline">
                    <Rating value={avg} count={reviews.length} />
                  </a>
                )}
              </div>
              {description && <p className="wq-pdp-lead">{description.split(/\n\s*\n/)[0]}</p>}
              {book.isBook && <BookCard facts={book.facts} />}
              <StockLine stock={product.stock} count className="mt-5 mb-7" />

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
                  <p className="wq-opt-legend mb-3">{st("المجموعة فيها")}</p>
                  <ul className="wq-group">
                    {product.bundleItems.map((item, i) => (
                      <li key={i} className="wq-row">
                        {item.image && (
                          <span className="wq-plate relative size-12 shrink-0 overflow-hidden">
                            <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-(--wq-ink)">{item.productName}</span>
                        <span className="wq-num text-sm text-(--wq-ink-2)">× {num(item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {assurances.length > 0 && (
                <ul className="wq-assure">
                  {assurances.map(({ Icon, title, note }) => (
                    <li key={title}>
                      <Icon aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm text-(--wq-ink)">{title}</span>
                        <span className="block text-xs text-(--wq-ink-2)">{note}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {wa && (
                <a href={waWith(wa, askAboutMessage(product.name))} target="_blank" rel="noopener noreferrer" className="wq-ask">
                  <MessageCircle aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-(--wq-ink)">{st("عندك سؤال عن المنتج؟")}</span>
                    <span className="block text-xs text-(--wq-ink-2)">{st("اسأل المتجر على واتساب عن أي تفصيلة أو ميعاد التوصيل.")}</span>
                  </span>
                </a>
              )}

              <div className="mt-8 border-t border-(--wq-line)">
                {description && (
                  <Fold title={st("الوصف")}>
                    <p className="whitespace-pre-line text-[0.9375rem] leading-8 text-(--wq-ink-2)">{description}</p>
                  </Fold>
                )}
                {care.length > 0 && (
                  <Fold title={st("المحتويات")} open>
                    <dl className="wq-specs">
                      {care.map((a) => (
                        <div key={a.key}>
                          <dt>{a.key}</dt>
                          <dd>{a.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </Fold>
                )}
                <Fold title={st("التفاصيل")}>
                  <dl className="wq-specs">
                    {specs.map((s) => (
                      <div key={s.label} className={s.book ? "wq-bookrow" : undefined}>
                        <dt>{s.label}</dt>
                        <dd dir={s.ltr ? "ltr" : undefined}>
                          {s.href ? (
                            <Link href={s.href} className="wq-link">
                              <span className="wq-underline">{s.value}</span>
                            </Link>
                          ) : (
                            <span className={s.ltr ? "inline-block" : undefined}>{s.value}</span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Fold>
                {shipping.length > 0 && (
                  <Fold title={st("الشحن والاستبدال")}>
                    <ul className="space-y-2.5 text-sm">
                      {shipping.map((s) => (
                        <li key={s.id} className="flex flex-wrap justify-between gap-x-4">
                          <span className="text-(--wq-ink)">
                            {s.name}
                            {s.estimatedDays ? <span className="text-(--wq-ink-2)">{" "}{st("· خلال {0}", days(s.estimatedDays))}</span> : null}
                          </span>
                          <span className="wq-num">{s.price === 0 ? st("مجاني") : formatPrice(s.price / 100)}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={buildStoreUrl(store.slug, policyPath("returns"))} className="wq-link mt-4 text-sm">
                      <span className="wq-underline">{st("سياسة الاستبدال والاسترجاع")}</span>
                    </Link>
                  </Fold>
                )}
              </div>
            </div>
          </div>
        </div>
      </Wrap>

      {(reviews.length > 0 || acceptsReviews) && (
        <Band tone="alt" id="reviews" className="wq-section mt-(--wq-section) scroll-mt-28">
          <Wrap>
            <SectionHead align="center" title={st("آراء العملاء")} note={st("من عملاء اشتروا المنتج ده.")} />
            {reviews.length > 0 && <Reviews reviews={reviews} />}
            {acceptsReviews && <WriteReview storeSlug={store.slug} productId={product.id} skin={REVIEW_SKIN} first={reviews.length === 0} className={reviews.length > 0 ? "mt-10" : undefined} />}
          </Wrap>
        </Band>
      )}

      {related.length > 0 && (
        <Band className="wq-section">
          <Rail label={st("منتجات مشابهة")} title={st("ممكن تعجبك كمان")} href={categoryHref} linkLabel={st("كل القسم")} listClassName="wq-shelf--cards">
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
