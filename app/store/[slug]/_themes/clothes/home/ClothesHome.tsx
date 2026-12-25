import Link from "next/link";
import { Shirt } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { renderSections, type SectionRegistry } from "../../shared/sections";
import { whatsappHref } from "../../shared/social";
import type { HomeViewProps, ProductCardData } from "../../types";
import { ProductGrid } from "../product/ProductCard";
import Countdown from "../sections/Countdown";
import { AboutBrand, Collections, JoinBand, MediaBanner, OfferStrip, Promises, RichText, Stats, Testimonials } from "../sections/Editorial";
import Hero from "../sections/Hero";
import Looks from "../sections/Looks";
import { BestSellers, DealsBand, ShelfRow } from "../sections/ProductSections";
import CategoryTabs from "../sections/CategoryTabs";
import ShopTheLook from "../sections/ShopTheLook";
import SizeFinder from "../sections/SizeFinder";
import StudioEmpty from "../sections/StudioEmpty";
import { categoryTabs, lookPieces, storeLetters } from "../lib/clothes";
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

/** A section that's on but has nothing to show yet: a marker in the Studio
 *  canvas, nothing on the live store. */
const orEmpty = (node: React.ReactNode, title: string, hint: string) => node ?? <StudioEmpty title={title} hint={hint} />;

/** Pieces for the campaign's corner: in-stock featured first, then the rest. */
function season(c: Ctx) {
  const list = unique(c).filter((p) => p.stock > 0);
  return [...list.filter((p) => p.isFeatured), ...list.filter((p) => !p.isFeatured)];
}

/** Casho Clothes's section registry: every merchant section key → a Clothes
 *  section. Order and visibility come from the Studio. */
const REGISTRY: SectionRegistry<Ctx> = {
  showHero: (c) => <Hero style={c.layout.heroStyle} store={c.store} banners={c.banners} products={season(c)} />,
  showOfferStrip: (c) => orEmpty(c.sectionContent.offerStrip?.items?.some((s) => s.trim()) ? <OfferStrip content={c.sectionContent.offerStrip} /> : null, st("شريط العروض"), st("اضغط هنا واكتب عروضك.")),
  showCategories: (c) =>
    orEmpty(
      c.categories.some((k) => k.productCount > 0) ? <Looks categories={c.categories} storeSlug={c.store.slug} style={c.layout.categoryCardStyle} /> : null,
      st("التصنيفات"),
      st("هتظهر هنا أول ما تضيف تصنيف فيه منتجات."),
    ),
  showFeaturedProducts: (c) =>
    orEmpty(c.featured.length > 0 ? <ShelfRow products={c.featured} storeSlug={c.store.slug} title={st("مختارات المتجر")} href={buildStoreUrl(c.store.slug, "/products?featured=true")} /> : null, st("المنتجات المميزة"), st("علّم منتجاتك كمميزة وهتظهر هنا.")),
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
  showShopTheLook: (c) => {
    const pieces = lookPieces(unique(c));
    const banner = c.banners[1] ?? c.banners[0] ?? null;
    return orEmpty(
      banner && pieces.length >= 2 ? <ShopTheLook banner={banner} pieces={pieces} storeSlug={c.store.slug} /> : null,
      st("اشتري اللوك"),
      st("هيتملى لوحده أول ما يبقى عندك بانر وقطع متاحة من قسمين أو أكتر."),
    );
  },
  showCategoryTabs: (c) => {
    const slugOf = new Map(c.categories.map((k) => [k.name.trim(), k.slug]));
    const tabs = categoryTabs(unique(c)).map((t) => ({ ...t, href: buildStoreUrl(c.store.slug, slugOf.has(t.name) ? `/categories/${slugOf.get(t.name)}` : "/products") }));
    return orEmpty(tabs.length >= 2 ? <CategoryTabs tabs={tabs} storeSlug={c.store.slug} /> : null, st("الأكثر طلبًا في كل قسم"), st("هيتملى لوحده أول ما يبقى عندك قسمين فيهم قطعتين أو أكتر."));
  },
  showSizeFinder: (c) => {
    const sizes = storeLetters(unique(c).map((p) => p.sizes)).map((x) => x.label);
    return orEmpty(sizes.length >= 2 ? <SizeFinder storeSlug={c.store.slug} sizes={sizes} /> : null, st("اعرف مقاسك"), st("هيشتغل لوحده أول ما منتجاتك يبقى ليها مقاسات زي S و M و L."));
  },
  showUrgency: (c) => {
    const u = c.sectionContent.urgency;
    const list = deals(c);
    return orEmpty(
      list.length > 0 ? (
        <DealsBand
          products={list}
          storeSlug={c.store.slug}
          title={u?.headline || st("خصومات لفترة محدودة")}
          lowStock={u?.showStockBadge !== false}
          timer={u?.timerEndDate ? <Countdown endDate={u.timerEndDate} label={u.timerLabel} /> : undefined}
        />
      ) : null,
      st("عرض لفترة محدودة"),
      st("حط سعر قبل الخصم على منتجاتك وهتظهر هنا، واضبط العداد من هنا."),
    );
  },
  showHeroBanner: (c) => orEmpty(c.sectionContent.heroBanner?.backgroundImage || c.sectionContent.heroBanner?.headline ? <MediaBanner content={c.sectionContent.heroBanner} storeSlug={c.store.slug} dir={c.dir} /> : null, st("بانر مخصص"), st("اضغط هنا وحط صورتك وكلامك.")),
  showLatestProducts: (c) =>
    c.latest.length > 0 ? (
      <Band className="cl-section">
        <Wrap>
          <SectionHead title={st("وصل حديثًا")} href={buildStoreUrl(c.store.slug, "/products?sort=newest")} />
          <ProductGrid products={c.latest} storeSlug={c.store.slug} />
        </Wrap>
      </Band>
    ) : (
      <Wrap className="cl-section">
        <Empty
          icon={<Shirt />}
          title={st("الكوليكشن جاي قريب")}
          description={st("المتجر بيجهز قطعه دلوقتي. ارجع تاني قريب.")}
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

export default function ClothesHome(props: HomeViewProps) {
  return <div className="cl-home">{renderSections({ sections: props.sections, registry: REGISTRY, ctx: props })}</div>;
}
