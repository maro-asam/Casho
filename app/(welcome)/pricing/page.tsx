import type { Metadata } from "next";
import ApplePricing from "../_components/apple/ApplePricing";
import FinalCTA from "../_components/apple/FinalCTA";
import { FaqSection, PageHero, RelatedLinks } from "../_components/seo/parts";
import { loadWelcomePlans, monthlyPrices, softwareNode } from "../_lib/plans";
import { breadcrumbNode, faqNode, graph, organizationNode, sitePageMetadata } from "@/lib/seo/site";
import { jsonLd } from "@/lib/seo/store-seo";

export const revalidate = 300;

function describe(from: string | null) {
  return `أسعار باقات كاشو للمتجر الإلكتروني وسيستم الكاشير بالجنيه المصري${from ? `، من ${from} جنيه في الشهر` : ""}. قارن المميزات، من غير عمولة لكاشو على طلباتك، وجرّب ٣ أيام مجانًا.`;
}

const lowest = (plans: Awaited<ReturnType<typeof loadWelcomePlans>>) => {
  const prices = monthlyPrices(plans);
  return prices.length ? Math.min(...prices).toLocaleString("en-US") : null;
};

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata({
    title: "أسعار كاشو Casho: باقات المتجر الإلكتروني والكاشير بالجنيه",
    description: describe(lowest(await loadWelcomePlans())),
    path: "/pricing",
  });
}

const FAQ = [
  { question: "التجربة المجانية فيها إيه؟", answer: "٣ أيام بكل مميزات أعلى باقة، ومن غير بطاقة ائتمان. لو محبتش تكمّل مش هتدفع حاجة." },
  { question: "كاشو بياخد نسبة من مبيعاتي؟", answer: "لأ، 0% عمولة على الطلبات في كل الباقات. بوابة الدفع وشركة الشحن ليهم رسومهم هم." },
  { question: "بدفع الاشتراك إزاي؟", answer: "من رصيد متجرك بالجنيه: بتشحنه بفودافون كاش أو إنستاباي أو تحويل بنكي أو كارت، والاشتراك بيتخصم منه." },
  { question: "أقدر أغيّر الباقة بعدين؟", answer: "أيوه، تقدر تترقّى أو تلغي في أي وقت من لوحة التحكم، ومتجرك ومنتجاتك بيفضلوا زي ما هم." },
];

export default async function PricingPage() {
  const plans = await loadWelcomePlans();
  const structured = graph(
    organizationNode,
    softwareNode(plans, describe(lowest(plans))),
    breadcrumbNode([{ name: "الأسعار", path: "/pricing" }]),
    faqNode(FAQ),
  );

  return (
    <div className="al" dir="rtl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <PageHero
        compact
        eyebrow="أسعار كاشو"
        title="متجر إلكتروني وكاشير"
        accent="باشتراك واضح بالجنيه."
        subtitle="من غير عمولة لكاشو على طلباتك، ومن غير مصاريف خفية."
      />
      <div className="h-[clamp(48px,7vw,88px)] bg-(--al-bg)" />
      <ApplePricing plans={plans} />
      <FaqSection items={FAQ} title="أسئلة عن الأسعار." />
      <RelatedLinks
        surface
        links={[
          { label: "أنهي باقة تناسبك؟", href: "/blog/casho-subscription-plans-which-one-is-right" },
          { label: "كاشو ولا شوبيفاي؟", href: "/compare/shopify" },
          { label: "إنشاء متجر إلكتروني", href: "/online-store" },
          { label: "سيستم كاشير للمحلات", href: "/pos-system" },
        ]}
      />
      <FinalCTA />
    </div>
  );
}
