import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { renderSections, type SectionRegistry } from "../../shared/sections";
import { whatsappHref } from "../../shared/social";
import type { HomeViewProps, ProductCardData } from "../../types";
import { ProductGrid } from "../product/ProductCard";
import Categories from "../sections/Categories";
import Countdown from "../sections/Countdown";
import { AboutBrand, Collections, JoinBand, MediaBanner, OfferStrip, Promises, RichText, Stats, Testimonials } from "../sections/Editorial";
import Hero from "../sections/Hero";
import { BestSellers, DealsBand } from "../sections/ProductSections";
import StudioEmpty from "../sections/StudioEmpty";
import SupplyList from "../sections/SupplyList";
import { supplyList } from "../lib/supply";
import { Band, Empty, SectionHead, Wrap, btn, discountPercent } from "../ui";
import { st } from "@/lib/i18n/storefront";

type Ctx = HomeViewProps;

/** Distinct products across the lists the page already loaded. */
function unique(c: Ctx) {
  const seen = new Set<string>();
  return [...c.featured, ...c.bestSellers, ...c.latest].filter((p) => !seen.has(p.id) && seen.add(p.id));
}

/** Every in-stock piece on the page with a real discount, best first. */
function deals(c: Ctx): ProductCardData[] {
  return unique(c)
    .filter((p) => p.stock > 0 && discountPercent(p.price, p.compareAtPrice) > 0)
    .sort((a, b) => discountPercent(b.price, b.compareAtPrice) - discountPercent(a.price, a.compareAtPrice));
}

/** Pieces for the welcome window: in-stock featured first, then the rest. */
function window_(c: Ctx) {
  const list = unique(c).filter((p) => p.stock > 0);
  return [...list.filter((p) => p.isFeatured), ...list.filter((p) => !p.isFeatured)];
}

/** A section that's on but has nothing to show yet: a marker in the Studio
 *  canvas, nothing on the live store. */
const orEmpty = (node: React.ReactNode, title: string, hint: string) => node ?? <StudioEmpty title={title} hint={hint} />;

/** A titled grid of cards — what most of the page is made of, so a shopper
 *  sees every piece without swiping. */
function GridSection({ products, storeSlug, title, href, tone = "page", max = 8 }: { products: ProductCardData[]; storeSlug: string; title: string; href?: string; tone?: "page" | "alt"; max?: number }) {
  return (
    <Band tone={tone} className="wq-section">
      <Wrap>
        <SectionHead title={title} href={href} />
        <ProductGrid products={products.slice(0, max)} storeSlug={storeSlug} />
      </Wrap>
    </Band>
  );
}

/** Casho Waraq's section registry: every merchant section key → a Waraq
 *  section. Order and visibility come from the Studio. */
const REGISTRY: SectionRegistry<Ctx> = {
  showHero: (c) => <Hero style={c.layout.heroStyle} store={c.store} banners={c.banners} products={window_(c)} />,
  showOfferStrip: (c) => orEmpty(c.sectionContent.offerStrip?.items?.some((s) => s.trim()) ? <OfferStrip content={c.sectionContent.offerStrip} /> : null, st("شريط العروض"), st("اضغط هنا واكتب عروضك.")),
  showCategories: (c) =>
    orEmpty(
      c.categories.some((k) => k.productCount > 0) ? <Categories categories={c.categories} storeSlug={c.store.slug} style={c.layout.categoryCardStyle} /> : null,
      st("التصنيفات"),
      st("هتظهر هنا أول ما تضيف تصنيف فيه منتجات."),
    ),
  showFeaturedProducts: (c) =>
    orEmpty(
      c.featured.length > 0 ? <GridSection products={c.featured} storeSlug={c.store.slug} title={st("مختارات لك")} href={buildStoreUrl(c.store.slug, "/products?featured=true")} /> : null,
      st("المنتجات المميزة"),
      st("علّم منتجاتك كمميزة وهتظهر هنا."),
    ),
  showCollections: (c) =>
    orEmpty(
      c.sectionContent.collections?.items?.length || c.categories.filter((k) => k.productCount > 0).length > 1 ? <Collections content={c.sectionContent.collections} categories={c.categories} storeSlug={c.store.slug} /> : null,
      st("معرض المجموعات"),
      st("هيتملى من تصنيفاتك أول ما يبقى عندك تصنيفين فيهم منتجات."),
    ),
  showBestSellers: (c) =>
    orEmpty(
      c.bestSellers.length > 0 ? (
        <BestSellers products={c.bestSellers} storeSlug={c.store.slug} title={c.sectionContent.bestSellers?.headline || st("الأكثر طلبًا")} max={c.sectionContent.bestSellers?.maxProducts ?? 8} href={buildStoreUrl(c.store.slug, "/products")} />
      ) : null,
      st("الأكثر مبيعًا"),
      st("هتظهر هنا لوحدها أول ما المتجر يبدأ يبيع."),
    ),
  showUrgency: (c) => {
    const u = c.sectionContent.urgency;
    const list = deals(c);
    return orEmpty(
      list.length > 0 ? (
        <DealsBand
          products={list}
          storeSlug={c.store.slug}
          title={u?.headline || st("عروض لفترة محدودة")}
          lowStock={u?.showStockBadge !== false}
          timer={u?.timerEndDate ? <Countdown endDate={u.timerEndDate} label={u.timerLabel} /> : undefined}
        />
      ) : null,
      st("عرض لفترة محدودة"),
      st("حط سعر قبل الخصم على منتجاتك وهتظهر هنا، واضبط العداد من هنا."),
    );
  },
  showSupplyList: (c) => {
    // Best sellers first, then featured, then the newest: what people buy leads the list.
    const items = supplyList([...c.bestSellers, ...c.featured, ...c.latest]);
    return orEmpty(
      items.length > 0 ? <SupplyList items={items} storeSlug={c.store.slug} /> : null,
      st("جهّز طلبك"),
      st("هتتملى لوحدها أول ما يبقى عندك منتجات متاحة من غير مقاسات أو ألوان في ٣ أقسام أو أكتر."),
    );
  },
  showHeroBanner: (c) => orEmpty(c.sectionContent.heroBanner?.backgroundImage || c.sectionContent.heroBanner?.headline ? <MediaBanner content={c.sectionContent.heroBanner} storeSlug={c.store.slug} dir={c.dir} /> : null, st("بانر مخصص"), st("اضغط هنا وحط صورتك وكلامك.")),
  showLatestProducts: (c) =>
    c.latest.length > 0 ? (
      <GridSection products={c.latest} storeSlug={c.store.slug} title={st("وصل حديثًا")} href={buildStoreUrl(c.store.slug, "/products?sort=newest")} />
    ) : (
      <Wrap className="wq-section">
        <Empty
          icon={<ShoppingBag />}
          title={st("المنتجات جاية قريب")}
          description={st("المتجر بيجهز منتجاته دلوقتي. ارجع تاني قريب.")}
          action={
            <Link href={buildStoreUrl(c.store.slug, "/contact")} className={btn({ variant: "outline" })}>
              {st("تواصل مع المتجر")}
            </Link>
          }
        />
      </Wrap>
    ),
  showWhyChooseUs: (c) => orEmpty(c.sectionContent.whyChooseUs?.cards?.some((k) => k.title?.trim()) ? <Promises content={c.sectionContent.whyChooseUs} storeName={c.store.name} /> : null, st("ليه تشتري مننا؟"), st("اضغط هنا واكتب مميزات متجرك.")),
  showAboutBrand: (c) =>
    orEmpty(
      c.sectionContent.aboutBrand?.text?.trim() || c.sectionContent.aboutBrand?.headline?.trim() || c.store.description?.trim() ? (
        <AboutBrand content={c.sectionContent.aboutBrand} storeName={c.store.name} storeSlug={c.store.slug} description={c.store.description} />
      ) : null,
      st("عن المتجر"),
      st("اضغط هنا واحكي قصة متجرك."),
    ),
  showSocialProof: (c) => orEmpty(c.sectionContent.socialProof?.stats?.some((s) => s.value?.trim()) ? <Stats content={c.sectionContent.socialProof} /> : null, st("أرقام الثقة"), st("اضغط هنا واكتب أرقامك الحقيقية.")),
  showTestimonials: (c) => orEmpty(c.sectionContent.testimonials?.items?.some((t) => t.text?.trim()) ? <Testimonials content={c.sectionContent.testimonials} /> : null, st("آراء العملاء"), st("اضغط هنا وضيف آراء عملائك.")),
  showRichText: (c) => orEmpty(c.sectionContent.richText?.heading?.trim() || c.sectionContent.richText?.paragraph?.trim() ? <RichText content={c.sectionContent.richText} /> : null, st("نص"), st("اضغط هنا واكتب عنوان وفقرة.")),
  showNewsletter: (c) => <JoinBand content={c.sectionContent.newsletter} storeName={c.store.name} storeSlug={c.store.slug} whatsappHref={whatsappHref(c.whatsapp)} />,
};

export default function WaraqHome(props: HomeViewProps) {
  return <div className="wq-home">{renderSections({ sections: props.sections, registry: REGISTRY, ctx: props })}</div>;
}
