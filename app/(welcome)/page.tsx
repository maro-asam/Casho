import type { Metadata } from "next";
import { getPublishedShowcase } from "@/lib/showcase/public";
import HeroBlueprint from "./_components/apple/HeroBlueprint";
import PosStage from "./_components/apple/PosStage";
import LiveStats from "./_components/apple/LiveStats";
import Testimonials from "./_components/apple/Testimonials";
import { getPublishedTestimonials } from "@/lib/testimonials/public";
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
import { jsonLd } from "@/lib/seo/store-seo";
import { faqNode, graph, organizationNode, sitePageMetadata, websiteNode } from "@/lib/seo/site";
import { cheapestPosPlan, loadWelcomePlans, softwareNode } from "./_lib/plans";
import { translations } from "./_i18n/translations";

// Cached (ISR): plan and example edits revalidate "/" right away
// (actions/admin/admin-plans.actions.ts, actions/admin/showcase.actions.ts),
// this window is only the safety net.
export const revalidate = 300;

// Says what people search for ("إنشاء متجر إلكتروني", "سيستم كاشير") next to the
// name in both scripts: "كاشو" alone is also the cashew nut and other companies.
const TITLE = "كاشو Casho | إنشاء متجر إلكتروني وسيستم كاشير في مصر";
const DESCRIPTION =
  "اعمل متجرك الإلكتروني وكاشير محلك على نفس المخزون مع كاشو Casho. ثيمات عربية لكل مجال، دفع بفودافون كاش وإنستاباي، وشحن ببوسطة. جرّب ٣ أيام مجانًا.";

export const metadata: Metadata = sitePageMetadata({ title: TITLE, description: DESCRIPTION, path: "/" });

export default async function Page() {
  const [plans, showcase, seasonal, stats, testimonials] = await Promise.all([
    loadWelcomePlans(),
    getPublishedShowcase(),
    getSeasonalSettings(),
    getLandingStats(),
    getPublishedTestimonials(),
  ]);

  const structured = graph(
    organizationNode,
    websiteNode,
    softwareNode(plans, DESCRIPTION),
    faqNode(translations.ar.faq.items),
  );

  // Apple-style landing: full-bleed sections alternating light / dark,
  // one idea per section. Tokens + glass recipes in _components/apple/apple.css.
  return (
    <div className="al">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <LandingPageTracker />
      <HeroBlueprint snow={seasonal.christmas} />
      <LiveStats stats={stats} themeCount={THEME_CATALOG.length} />
      <PosStage posPlan={cheapestPosPlan(plans)} />
      <Bento />
      <ThemesRail />
      {showcase.length > 0 && <Showcase sites={showcase} />}
      {testimonials.length > 0 && <Testimonials items={testimonials} />}
      <SharksTeaser />
      <ApplePricing plans={plans} />
      <AppleFAQ />
      <FinalCTA />
    </div>
  );
}
