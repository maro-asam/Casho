import type { Metadata } from "next";
import { APP_HOST_URL, sitePageMetadata } from "@/lib/seo/site";
import { cookies } from "next/headers";
import { SIGNUP_REF_COOKIE, resolveFirstReferral } from "@/lib/sales/attribution";
import { FREE_TRIAL_DAYS } from "@/lib/subscriptions";
import { RegisterForm } from "../_components/forms/register-form";

// One canonical for every ?ref= / ?theme= / ?store= link.
export const metadata: Metadata = {
  ...sitePageMetadata({
    title: "اعمل متجرك الإلكتروني مجانًا | كاشو Casho",
    description: "سجّل في كاشو واعمل متجرك الأونلاين وكاشير محلك في دقايق. تجربة مجانية ٣ أيام من غير بطاقة ائتمان.",
    path: `${APP_HOST_URL}/register`,
  }),
  robots: { index: true, follow: true },
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string; store?: string }> }) {
  const { ref, store } = await searchParams;
  // The link's code first, then one remembered from an earlier visit — only a
  // code that resolves is shown as "you're signing up with code X".
  const referral = await resolveFirstReferral(ref, (await cookies()).get(SIGNUP_REF_COOKIE)?.value);
  return (
    <RegisterForm
      refCode={referral?.code}
      // The landing hero's "claim your store name" bar hands the name over.
      initialStoreName={store?.trim().slice(0, 60) || undefined}
      trialDays={FREE_TRIAL_DAYS}
    />
  );
}
