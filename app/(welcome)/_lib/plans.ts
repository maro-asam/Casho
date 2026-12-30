import { getAllActivePlans } from "@/lib/entitlements";
import { FEATURE_KEYS } from "@/lib/entitlements/feature-keys";
import { ORG_ID, SITE_URL } from "@/lib/seo/site";
import type { WelcomePlan } from "../_components/Pricing";

/** The live plans, shaped for the pricing cards (home page and /pricing). */
export async function loadWelcomePlans(): Promise<WelcomePlan[]> {
  const plans = await getAllActivePlans();
  return plans.map((plan) => ({
    id: plan.id,
    key: plan.key,
    slug: plan.slug,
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
}

/** Name of the cheapest plan that includes the POS, so a POS section says where it comes from. */
export function cheapestPosPlan(plans: WelcomePlan[]) {
  return (
    plans
      .filter((plan) => plan.features.some((f) => f.key === FEATURE_KEYS.POS))
      .sort((a, b) => a.monthlyPrice - b.monthlyPrice)[0]?.name ?? null
  );
}

/** Monthly prices in pounds (stored in piasters). */
export const monthlyPrices = (plans: WelcomePlan[]) => plans.map((p) => p.monthlyPrice / 100).filter((n) => n > 0);

/** Casho as a product, with its real prices. */
export function softwareNode(plans: WelcomePlan[], description: string) {
  const prices = monthlyPrices(plans);
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE_URL}/#app`,
    name: "كاشو",
    alternateName: "Casho",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: SITE_URL,
    image: `${SITE_URL}/og-home.jpg`,
    description,
    inLanguage: "ar",
    publisher: { "@id": ORG_ID },
    ...(prices.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "EGP",
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
            url: `${SITE_URL}/pricing`,
          },
        }
      : {}),
  };
}
