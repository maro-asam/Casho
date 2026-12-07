import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Clock, HeartPulse, MessageCircle, PackageCheck, ShieldCheck, Truck } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";

import type { ProductViewProps, ReviewData } from "../../types";
import { WriteReview, type ReviewSkin } from "../../shared/reviews/WriteReview";
import { whatsappHref } from "../../shared/social";
import { askAboutMessage, isSupplement, waWith } from "../lib/coach";
import BuyForm from "../product/BuyForm";
import ProductCard from "../product/ProductCard";
import Rail from "../product/Rail";
import RecentlyViewed, { TrackView } from "../sections/RecentlyViewed";
import { Crumbs, Note, OPTION_LABEL, Price, Rating, SectionHeader, StockLine, Wrap, days, discountPercent, isFlavor, num, btn } from "../ui";
import DetailTabs from "./DetailTabs";
import Gallery from "./Gallery";
import { formatPrice, st, storeIntlLocale } from "@/lib/i18n/storefront";

function Reviews({ reviews }: { reviews: ReviewData[] }) {
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const dist = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-12">
      <div className="h-fit rounded-(--gy-r) bg-(--gy-btn) p-6 text-(--gy-btn-ink)">
        <p className="text-6xl leading-none font-black">{avg.toFixed(1)}</p>
        <Rating value={avg} size="md" className="mt-3 [&_svg]:fill-current [&_svg]:text-current" />
        <p className="mt-1 text-sm opacity-90">{st("من {0} تقييم", num(reviews.length))}</p>
        <ul className="mt-5 space-y-2">
          {dist.map(({ star, count }) => (
            <li key={star} className="flex items-center gap-3 text-xs">
              <span className="w-3 tabular-nums">{num(star)}</span>
              <span className="relative h-1.5 flex-1 overflow-hidden bg-black/25">
                <span className="absolute inset-y-0 start-0 bg-current" style={{ width: `${(count / reviews.length) * 100}%` }} />
              </span>
              <span className="w-6 text-end tabular-nums opacity-90">{num(count)}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="divide-y divide-(--gy-line)">
        {reviews.slice(0, 8).map((r) => (
          <li key={r.id} className="py-5 first:pt-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-(--gy-r-sm) bg-(--gy-band) text-sm font-black text-(--gy-ink)">
                  {r.customerAvatar ? <Image src={r.customerAvatar} alt="" fill sizes="40px" className="object-cover" /> : [...r.customerName][0]}
                </span>
                <div>
                  <p className="text-sm font-extrabold text-(--gy-ink)">{r.customerName}</p>
                  <time className="text-xs text-(--gy-quiet)" dateTime={new Date(r.reviewDate).toISOString()}>
                    {new Date(r.reviewDate).toLocaleDateString(storeIntlLocale(), { year: "numeric", month: "long", day: "numeric" })}
                  </time>
                </div>
              </div>
              <Rating value={r.rating} />
            </div>
            {r.verifiedPurchase && (
              <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-(--gy-ok)">
                <BadgeCheck className="size-3.5" />
                {st("مشتري مؤكد")}
              </p>
            )}
            {r.title && <p className="gy-h4 mt-2">{r.title}</p>}
            <p className="mt-1 whitespace-pre-line text-[0.9375rem] leading-7">{r.content}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The shared "write a review" form, in this theme's fields, buttons and star color. */
const REVIEW_SKIN: ReviewSkin = {
  label: "text-sm font-bold text-(--gy-ink)",
  field: "gy-field",
  button: btn({ size: "lg" }),
  secondary: btn({ variant: "outline" }),
  panel: "gy-panel p-5 sm:p-6",
  ok: "var(--gy-ok)",
  bad: "var(--gy-sale)",
  star: "var(--gy-star)",
};

export default function GymProduct({ store, product, reviews, acceptsReviews, related, shipping, whatsapp }: ProductViewProps) {
  const off = discountPercent(product.price, product.compareAtPrice);
  const inStock = product.stock > 0;
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const categoryHref = buildStoreUrl(store.slug, `/categories/${product.category.slug}`);
  const cheapest = shipping.length ? shipping.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const fastest = shipping.filter((s) => s.estimatedDays).sort((a, b) => (a.estimatedDays ?? 99) - (b.estimatedDays ?? 99))[0];
  const description = product.description?.trim();
  const wa = whatsappHref(whatsapp);
  const supplement = isSupplement(product.category.name, product.name);

  const specs = [
    { label: st("القسم"), value: product.category.name, href: categoryHref },
    product.brand ? { label: st("البراند"), value: product.brand } : null,
    product.sku ? { label: st("كود المنتج"), value: product.sku, ltr: true } : null,
    product.weight !== null ? { label: st("الوزن"), value: st("{0} كجم", num(product.weight)) } : null,
    product.sizes.length ? { label: OPTION_LABEL.size, value: product.sizes.join("، ") } : null,
    product.colors.length ? { label: isFlavor(product.colors, product.name, product.category.name) ? st("النكهة") : OPTION_LABEL.color, value: product.colors.join("، ") } : null,
  ].filter(Boolean) as { label: string; value: string; href?: string; ltr?: boolean }[];

  // Service facts from the store's real shipping methods only.
  const delivery = [
    cheapest && { Icon: Truck, title: cheapest.price === 0 ? st("توصيل مجاني متاح") : st("توصيل من {0}", formatPrice(cheapest.price / 100)), note: cheapest.name },
    fastest?.estimatedDays && { Icon: Clock, title: st("يوصلك خلال {0}", days(fastest.estimatedDays)), note: fastest.name },
    inStock && { Icon: PackageCheck, title: st("جاهز للطلب"), note: st("المتجر هيأكد معاك قبل الشحن") },
  ].filter(Boolean) as { Icon: typeof Truck; title: string; note: string }[];

  const badges = !inStock ? (
    <span className="gy-badge gy-badge--out">{st("غير متوفر")}</span>
  ) : (
    <>
      {off > 0 && <span className="gy-badge gy-badge--sale">{st("خصم {0}٪", num(off))}</span>}
      {product.isFeatured && <span className="gy-badge gy-badge--pick">{st("اختيار المتجر")}</span>}
    </>
  );

  const tabs = [
    description && { id: "description", label: st("الوصف"), content: <p className="gy-prose max-w-none text-[0.9375rem]">{description}</p> },
    { id: "specs", label: st("التفاصيل"), content: <Specs specs={specs} /> },
    shipping.length > 0 && { id: "shipping", label: st("التوصيل"), content: <ShippingList shipping={shipping} /> },
  ].filter(Boolean) as { id: string; label: string; content: React.ReactNode }[];

  return (
    <div className="pb-8">
      <TrackView storeSlug={store.slug} productId={product.id} />
      <Wrap>
        <Crumbs
          className="py-4"
          items={[
            { label: st("الرئيسية"), href: buildStoreUrl(store.slug) },
            { label: product.category.name, href: categoryHref },
            { label: product.name },
          ]}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
          <div className="min-w-0">
            <div className="lg:sticky lg:top-6">
              <Gallery images={product.gallery} name={product.name} badges={badges} />
            </div>
          </div>

          <div className="min-w-0">
            <Link href={categoryHref} className="gy-eyebrow hover:underline">
              {product.brand || product.category.name}
            </Link>
            <h1 className="gy-h1 mt-2 text-balance">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              <StockLine stock={product.stock} count />
              {reviews.length > 0 && (
                <a href="#reviews" className="inline-flex min-h-8 items-center hover:underline">
                  <Rating value={avg} count={reviews.length} />
                </a>
              )}
              {product.sku && (
                <span className="text-xs text-(--gy-quiet)">
                  {st("كود:")}{" "}<span dir="ltr">{product.sku}</span>
                </span>
              )}
            </div>
            <Price price={product.price} compareAt={product.compareAtPrice} size="xl" chip className="mt-5" />
            <hr className="my-6 border-(--gy-line)" />

            <BuyForm
              storeSlug={store.slug}
              stickyBar
              product={{
                id: product.id,
                name: product.name,
                categoryName: product.category.name,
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
              <div className="gy-panel mt-5 p-4">
                <p className="gy-h4 mb-3">{st("الباقة فيها")}</p>
                <ul className="space-y-2.5">
                  {product.bundleItems.map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      {item.image && (
                        <span className="gy-media relative size-12 shrink-0 rounded-(--gy-r-sm)">
                          <Image src={item.image} alt="" fill sizes="48px" className="gy-product-img" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-(--gy-ink)">{item.productName}</span>
                      <span className="gy-num text-sm text-(--gy-quiet)">× {num(item.quantity)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {delivery.length > 0 && (
              <ul className="mt-6 divide-y divide-(--gy-line) border-y border-(--gy-line)">
                {delivery.map(({ Icon, title, note }) => (
                  <li key={title} className="flex items-center gap-3 py-3">
                    <Icon className="size-5 shrink-0 text-(--gy-link)" />
                    <span className="min-w-0 flex-1 text-sm font-extrabold text-(--gy-ink)">{title}</span>
                    <span className="truncate text-xs text-(--gy-quiet)">{note}</span>
                  </li>
                ))}
              </ul>
            )}

            {wa && (
              <a
                href={waWith(wa, askAboutMessage(product.name))}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-4 flex items-center gap-3 rounded-(--gy-r) bg-(--gy-band) p-3.5 transition-colors hover:bg-(--gy-tint)"
              >
                <MessageCircle className="size-6 shrink-0 text-(--gy-ok)" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold text-(--gy-ink)">{st("محتار في المنتج ده؟")}</span>
                  <span className="block text-xs text-(--gy-quiet)">{st("اسأل المتجر على واتساب قبل ما تطلب")}</span>
                </span>
                <span className="text-sm font-extrabold text-(--gy-ok) group-hover:underline">{st("اسأل")}</span>
              </a>
            )}

            {supplement && (
              <Note icon={<HeartPulse />} className="mt-3">
                {st("المكملات مكمّلة لأكل متوازن ومش بديل عنه. لو عندك حالة صحية أو بتاخد دوا، اسأل دكتورك الأول، واقرا الجرعة المكتوبة على العبوة.")}
              </Note>
            )}
          </div>
        </div>

        <section id="details" aria-label={st("تفاصيل المنتج")} className="mt-10 scroll-mt-28 border-t border-(--gy-line) pt-8">
          <DetailTabs tabs={tabs} />
        </section>

        <section id="reviews" className="gy-section mt-4 scroll-mt-28">
          <SectionHeader title={st("تقييمات العملاء")} />
          {reviews.length > 0 ? (
            <Reviews reviews={reviews} />
          ) : (
            <p className="gy-panel flex items-center justify-center gap-2 px-5 py-8 text-center text-[0.9375rem]">
              <ShieldCheck className="size-5 text-(--gy-quiet)" />
              {st("لسه مفيش تقييمات للمنتج ده.")}
            </p>
          )}
          {acceptsReviews && <WriteReview storeSlug={store.slug} productId={product.id} skin={REVIEW_SKIN} className="mt-5" />}
        </section>

        {related.length > 0 && (
          <section className="gy-section">
            <Rail label={st("منتجات مشابهة")} eyebrow={product.category.name} title={st("ممكن يعجبك كمان")} href={categoryHref} linkLabel={st("كل القسم")}>
              {related.slice(0, 12).map((p, i) => (
                <li key={p.id} className="min-w-0">
                  <ProductCard product={p} storeSlug={store.slug} index={i} sizes="(max-width: 768px) 46vw, 22vw" />
                </li>
              ))}
            </Rail>
          </section>
        )}
      </Wrap>
      <RecentlyViewed storeSlug={store.slug} excludeId={product.id} />
    </div>
  );
}

function Specs({ specs }: { specs: { label: string; value: string; href?: string; ltr?: boolean }[] }) {
  return (
    <dl className="grid max-w-3xl gap-px overflow-hidden rounded-(--gy-r) border border-(--gy-line) bg-(--gy-line) text-[0.9375rem] sm:grid-cols-2">
      {specs.map((s) => (
        <div key={s.label} className="flex flex-col gap-0.5 bg-(--gy-card) px-4 py-3">
          <dt className="text-xs text-(--gy-quiet)">{s.label}</dt>
          <dd className="font-bold text-(--gy-ink)" dir={s.ltr ? "ltr" : undefined}>
            {s.href ? (
              <Link href={s.href} className="underline-offset-4 hover:text-(--gy-link) hover:underline">
                {s.value}
              </Link>
            ) : (
              <span className={s.ltr ? "inline-block" : undefined}>{s.value}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ShippingList({ shipping }: { shipping: ProductViewProps["shipping"] }) {
  return (
    <ul className="max-w-3xl text-[0.9375rem]">
      {shipping.map((s) => (
        <li key={s.id} className="flex justify-between gap-4 border-b border-(--gy-line) py-3 last:border-0">
          <span className="text-(--gy-ink)">
            {s.name}
            {s.estimatedDays ? <span className="text-(--gy-quiet)">{" "}{st("· خلال {0}", days(s.estimatedDays))}</span> : null}
          </span>
          <span className="gy-num shrink-0 font-extrabold text-(--gy-ink)">{s.price === 0 ? st("مجاني") : formatPrice(s.price / 100)}</span>
        </li>
      ))}
    </ul>
  );
}
