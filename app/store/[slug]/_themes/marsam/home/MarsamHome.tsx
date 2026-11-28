import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { renderSections, type SectionRegistry } from "../../shared/sections";
import { whatsappHref } from "../../shared/social";
import type { HomeViewProps, ProductCardData } from "../../types";
import { NibIcon } from "../icons";
import { factCount } from "../lib/service";
import { ProductGrid, cardService } from "../product/ProductCard";
import Categories from "../sections/Categories";
import Countdown from "../sections/Countdown";
import { AboutBrand, Collections, JoinBand, MediaBanner, OfferStrip, Promises, RichText, Stats, Testimonials } from "../sections/Editorial";
import Hero from "../sections/Hero";
import Process, { type ProcessKind } from "../sections/Process";
import { BestSellers, DealsBand, Packages, Spotlight } from "../sections/ProductSections";
import StudioEmpty from "../sections/StudioEmpty";
import { Band, Empty, SectionHead, Wrap, btn, discountPercent } from "../ui";
import { st } from "@/lib/i18n/storefront";

type Ctx = HomeViewProps;

/** Distinct products across the lists the page already loaded. */
function unique(c: Ctx) {
  const seen = new Set<string>();
  return [...c.featured, ...c.bestSellers, ...c.latest].filter((p) => !seen.has(p.id) && seen.add(p.id));
}

/** Every in-stock product on the page with a real discount, best first. */
function deals(c: Ctx): ProductCardData[] {
  return unique(c)
    .filter((p) => p.stock > 0 && discountPercent(p.price, p.compareAtPrice) > 0)
    .sort((a, b) => discountPercent(b.price, b.compareAtPrice) - discountPercent(a.price, a.compareAtPrice));
}

/** What the store sells, for the process steps: made-to-order services,
 *  downloads, or things that ship. */
function processKind(c: Ctx): ProcessKind {
  const all = unique(c);
  if (all.some((p) => cardService(p).isService)) return "service";
  if (all.length > 0 && all.every((p) => p.isDigital)) return "download";
  return "product";
}

/** Products worth comparing side by side: tiers of one thing first —
 *  products in one category whose names start the same ("شعار — أساسية",
 *  "شعار — احترافية") — else the category with the most products that
 *  describe themselves (delivery, revisions, files…). Up to four, cheapest
 *  first. */
function packageSet(c: Ctx): { category: string; products: ProductCardData[] } | null {
  const comparable = unique(c).filter((p) => p.categoryName && p.stock > 0 && factCount(cardService(p)) >= 2);
  const firstWord = (name: string) => name.trim().split(/[\s—–\-:،,]+/)[0] ?? "";
  const pick = (key: (p: ProductCardData) => string) => {
    const groups = new Map<string, ProductCardData[]>();
    for (const p of comparable) groups.set(key(p), [...(groups.get(key(p)) ?? []), p]);
    return [...groups.values()].filter((list) => list.length >= 2).sort((a, b) => b.length - a.length)[0];
  };
  const best = pick((p) => `${p.categoryName}|${firstWord(p.name)}`) ?? pick((p) => p.categoryName!);
  if (!best) return null;
  return { category: best[0].categoryName!, products: [...best].sort((a, b) => a.price - b.price).slice(0, 4) };
}

/** A section that's on but has nothing to show yet: a marker in the Studio
 *  canvas, nothing on the live store. */
const orEmpty = (node: React.ReactNode, title: string, hint: string) => node ?? <StudioEmpty title={title} hint={hint} />;

/** Casho Marsam's section registry: every merchant section key → a Marsam
 *  section. Order and visibility come from the Studio. */
const REGISTRY: SectionRegistry<Ctx> = {
  showHero: (c) => <Hero style={c.layout.heroStyle} store={c.store} banners={c.banners} products={unique(c).filter((p) => p.stock > 0)} categories={c.categories} />,
  showOfferStrip: (c) => orEmpty(c.sectionContent.offerStrip?.items?.some((s) => s.trim()) ? <OfferStrip content={c.sectionContent.offerStrip} /> : null, st("شريط العروض"), st("اضغط هنا واكتب عروضك.")),
  showCategories: (c) =>
    orEmpty(
      c.categories.some((k) => k.productCount > 0) ? <Categories categories={c.categories} storeSlug={c.store.slug} style={c.layout.categoryCardStyle} /> : null,
      st("الأقسام"),
      st("هتظهر هنا أول ما تضيف قسم فيه منتجات."),
    ),
  showFeaturedProducts: (c) =>
    orEmpty(c.featured.length > 0 ? <Spotlight products={c.featured} storeSlug={c.store.slug} href={buildStoreUrl(c.store.slug, "/products?featured=true")} /> : null, st("المنتجات المميزة"), st("علّم منتجاتك كمميزة وهتظهر هنا.")),
  showProcess: (c) => <Process kind={processKind(c)} storeSlug={c.store.slug} whatsappHref={whatsappHref(c.whatsapp)} />,
  showPackages: (c) => {
    const set = packageSet(c);
    return orEmpty(
      set ? <Packages products={set.products} category={set.category} storeSlug={c.store.slug} /> : null,
      st("مقارنة الباقات"),
      st("ضيف «مدة التسليم» و«التعديلات» و«الملفات» في خصائص منتجين أو أكتر من نفس القسم، وهيتقارنوا هنا."),
    );
  },
  showCollections: (c) =>
    orEmpty(
      c.sectionContent.collections?.items?.length || c.categories.filter((k) => k.productCount > 0).length > 1 ? <Collections content={c.sectionContent.collections} categories={c.categories} storeSlug={c.store.slug} /> : null,
      st("معرض المجموعات"),
      st("هيتملى من أقسامك أول ما يبقى عندك قسمين فيهم منتجات."),
    ),
  showBestSellers: (c) =>
    orEmpty(
      c.bestSellers.length > 0 ? (
        <BestSellers products={c.bestSellers} storeSlug={c.store.slug} title={c.sectionContent.bestSellers?.headline || st("الأكتر طلبًا عندنا")} max={c.sectionContent.bestSellers?.maxProducts ?? 8} href={buildStoreUrl(c.store.slug, "/products")} />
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
          title={u?.headline || st("عرض لفترة محدودة")}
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
      <Band className="ms-section">
        <Wrap>
          <SectionHead kicker={st("جديد")} index={6} title={st("أحدث الأعمال")} href={buildStoreUrl(c.store.slug, "/products?sort=newest")} />
          <ProductGrid products={c.latest} storeSlug={c.store.slug} />
        </Wrap>
      </Band>
    ) : (
      <Wrap className="ms-section">
        <Empty
          icon={<NibIcon />}
          title={st("الأعمال جاية قريب")}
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

export default function MarsamHome(props: HomeViewProps) {
  return <div className="ms-home">{renderSections({ sections: props.sections, registry: REGISTRY, ctx: props })}</div>;
}
