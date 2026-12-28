import type { Metadata } from "next";
import { getAllActivePlans } from "@/lib/entitlements";
import { getPublishedShowcase } from "@/lib/showcase/public";
import type { WelcomePlan } from "./_components/Pricing";
import HeroBlueprint from "./_components/apple/HeroBlueprint";
import PosStage from "./_components/apple/PosStage";
import LiveStats from "./_components/apple/LiveStats";
import { getLandingStats } from "@/lib/landing/stats-server";
import { THEME_CATALOG } from "@/lib/themes-catalog/catalog";
import Bento from "./_components/apple/Bento";
import ThemesRail from "./_components/apple/ThemesRail";
import Showcase from "./_components/apple/Showcase";
import ApplePricing from "./_components/apple/ApplePricing";
import AppleFAQ from "./_components/apple/AppleFAQ";
import FinalCTA from "./_components/apple/FinalCTA";
import SharksTeaser from "./_components/sharks/SharksTeaser";
import { getSeasonalSettings } from "@/lib/seasonal/settings";
import { LandingPageTracker } from "@/components/meta/meta-pixel";
import { FEATURE_KEYS } from "@/lib/entitlements/feature-keys";
import { jsonLd } from "@/lib/seo/store-seo";
import { translations } from "./_i18n/translations";

// Cached (ISR): plan and example edits revalidate "/" right away
// (actions/admin/admin-plans.actions.ts, actions/admin/showcase.actions.ts),
// this window is only the safety net.
export const revalidate = 300;

// The home page names the whole product (store + POS + stock), not only "an online store".
const TITLE = "كاشو | متجر أونلاين وكاشير ومخزون في سيستم واحد";
const DESCRIPTION =
  "كاشو منصة مصرية تعمل بيها متجرك الأونلاين وكاشير محلك على نفس المخزون، من فرع واحد لكذا فرع. ثيمات لكل مجال، دفع بفودافون كاش وإنستاباي والكروت، وشحن ببوسطة وأرامكس. جرّب ٣ أيام مجانًا.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  // Metadata objects merge shallowly: a page's openGraph replaces the layout's, so the image is repeated here.
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://casho.store",
    siteName: "Casho",
    locale: "ar_EG",
    type: "website",
    images: [{ url: "/og-home.jpg", width: 1200, height: 630, alt: TITLE }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og-home.jpg"] },
};

export default async function Page() {
  const [allPlans, showcase, seasonal, stats] = await Promise.all([
    getAllActivePlans(),
    getPublishedShowcase(),
    getSeasonalSettings(),
    getLandingStats(),
  ]);
  const plans: WelcomePlan[] = allPlans.map((plan) => ({
    id: plan.id,
    key: plan.key,
    name: plan.name,
    monthlyPrice: plan.monthlyPrice,
    yearlyPrice: plan.yearlyPrice,
    originalMonthlyPrice: plan.originalMonthlyPrice,
    discountPercent: plan.discountPercent,
    sortOrder: plan.sortOrder,
    features: plan.planFeatures
      .filter((pf) => pf.enabled && pf.feature.isActive)
      .sort((a, b) => a.feature.sortOrder - b.feature.sortOrder)
      .map((pf) => ({
        key: pf.feature.key,
        name: pf.feature.name,
        unit: pf.feature.unit,
        isUnlimited: pf.isUnlimited,
        limitValue: pf.limitValue,
        type: pf.feature.type,
        sortOrder: pf.feature.sortOrder,
      })),
  }));

  // The cheapest plan that includes the POS, so the POS section says where it comes from.
  const posPlan =
    [...plans]
      .filter((plan) => plan.features.some((f) => f.key === FEATURE_KEYS.POS))
      .sort((a, b) => a.monthlyPrice - b.monthlyPrice)[0]?.name ?? null;

  // Plan prices are piasters; Google wants pounds.
  const prices = plans.map((plan) => plan.monthlyPrice / 100).filter((n) => n > 0);
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://casho.store/#org",
        name: "Casho",
        alternateName: "كاشو",
        url: "https://casho.store",
        logo: "https://casho.store/logo.svg",
      },
      {
        "@type": "WebSite",
        "@id": "https://casho.store/#site",
        name: "كاشو",
        url: "https://casho.store",
        inLanguage: "ar",
        publisher: { "@id": "https://casho.store/#org" },
      },
      {
        "@type": "SoftwareApplication",
        name: "Casho",
        alternateName: "كاشو",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://casho.store",
        description: DESCRIPTION,
        publisher: { "@id": "https://casho.store/#org" },
        ...(prices.length
          ? {
              offers: {
                "@type": "AggregateOffer",
                priceCurrency: "EGP",
                lowPrice: Math.min(...prices),
                highPrice: Math.max(...prices),
                offerCount: prices.length,
              },
            }
          : {}),
      },
      {
        "@type": "FAQPage",
        mainEntity: translations.ar.faq.items.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    ],
  };

  // Apple-style landing: full-bleed sections alternating light / dark,
  // one idea per section. Tokens + glass recipes in _components/apple/apple.css.
  return (
    <div className="al">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <LandingPageTracker />
      <HeroBlueprint snow={seasonal.christmas} />
      <LiveStats stats={stats} themeCount={THEME_CATALOG.length} />
      <PosStage posPlan={posPlan} />
      <Bento />
      <ThemesRail />
      {showcase.length > 0 && <Showcase sites={showcase} />}
      <SharksTeaser />
      <ApplePricing plans={plans} />
      <AppleFAQ />
      <FinalCTA />
    </div>
  );
}
