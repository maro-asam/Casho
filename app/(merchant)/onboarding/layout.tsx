import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ReactNode } from "react";
import { requireAuth } from "@/actions/auth/require.actions";
import { prisma } from "@/lib/prisma";
import { requireVerifiedEmail } from "@/lib/auth/email-verification";
import DashboardI18nProvider from "@/lib/i18n/dashboard/provider";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export default async function OnboardingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await loadDashboardLocale();
  const user = await requireAuth();
  await requireVerifiedEmail(user.id);

  const store = await prisma.store.findFirst({
    where: { userId: user.id },
    select: { onboardingCompleted: true, planSelected: true },
    orderBy: { createdAt: "asc" },
  });

  // If onboarding was already completed (either flag), send to dashboard. Not while answering the
  // wizard's own finishing action: that re-renders this layout too, and would skip its last screen
  // («متجرك جاهز», with the button to the import they picked).
  const isActionResponse = (await headers()).has("next-action");
  if (!isActionResponse && (store?.onboardingCompleted || store?.planSelected)) {
    redirect("/dashboard");
  }

  return <DashboardI18nProvider locale={locale}>{children}</DashboardI18nProvider>;
}
