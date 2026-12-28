import type { Metadata } from "next";
import { breadcrumbNode, graph, sitePageMetadata } from "@/lib/seo/site";
import { jsonLd } from "@/lib/seo/store-seo";
import CompareHero from "../../_components/compare/CompareHero";
import FeeCalculator from "../../_components/compare/FeeCalculator";
import CompareTable from "../../_components/compare/CompareTable";
import MoveFromShopify from "../../_components/compare/MoveFromShopify";
import HonestTake from "../../_components/compare/HonestTake";
import FinalCTA from "../../_components/apple/FinalCTA";
import "../../_components/compare/compare.css";

export const metadata: Metadata = sitePageMetadata({
  title: "كاشو ولا شوبيفاي؟ مقارنة للتاجر في مصر | Casho vs Shopify",
  description:
    "مقارنة كاشو وشوبيفاي للبيع في مصر: العمولة على الطلبات، الاشتراك بالجنيه، فودافون كاش وإنستاباي، الشحن، والنقل من شوبيفاي لكاشو.",
  path: "/compare/shopify",
});

// Same system as the home page: white → gray → white → gray → white → black.
// Shopify facts are dated in _components/compare/copy.ts (`sources`).
export default function CompareShopifyPage() {
  return (
    <div className="al">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(graph(breadcrumbNode([{ name: "كاشو ولا شوبيفاي؟", path: "/compare/shopify" }]))) }}
      />
      <CompareHero />
      <FeeCalculator />
      <CompareTable />
      <MoveFromShopify />
      <HonestTake />
      <FinalCTA />
    </div>
  );
}
