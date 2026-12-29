import { Metadata } from "next";
import Link from "next/link";
import { Clock, MessageCircle, PauseCircle, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { RENEWAL_PLAN_SELECT, getRenewalQuote } from "@/lib/billing/renewal";
import { prisma } from "@/lib/prisma";
import { getDashboardContext } from "@/lib/store/store-guard";
import { formatMoney } from "@/lib/balance-ui/meta";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return {
  title: tr("الاشتراك متوقف"),
  robots: { index: false, follow: false },
};
}

export default async function TrialExpiredPage() {
  await loadDashboardLocale();
  await requireUserId();
  // The store the layout found closed: the merchant's own, or the one they work in.
  const ctx = await getDashboardContext();
  if (ctx && !ctx.isOwner) return <MemberNotice storeId={ctx.storeId} />;

  const store = await prisma.store.findFirst({
    where: { id: ctx?.storeId ?? "00000000-0000-0000-0000-000000000000" },
    select: {
      monthlyPrice: true,
      planSelected: true,
      billingCycle: true,
      balance: true,
      trialEndDate: true,
      subscriptionEndsAt: true,
      autoRenew: true,
      plan: { select: RENEWAL_PLAN_SELECT },
      _count: { select: { balanceTransactions: { where: { type: "SUBSCRIPTION_CHARGE" } } } },
    },
  });

  // What the renewal will really charge, and on which plan.
  const due = store ? await getRenewalQuote(store) : null;
  const price = due?.price ?? 0;
  const balance = store?.balance ?? 0;
  const shortfall = Math.max(0, price - balance);
  const neverPaid = (store?._count.balanceTransactions ?? 0) === 0 && !!store?.trialEndDate;
  const cycleWord = store?.billingCycle === "YEARLY" ? tr("سنة") : tr("شهر");
  const Icon = neverPaid ? Clock : PauseCircle;

  return (
    <div dir={tdir()} className="flex min-h-[calc(100vh-120px)] flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-(--sys-orange)/10 text-(--sys-orange)">
          <Icon className="size-8" />
        </div>

        <h1 className="text-2xl font-bold">{neverPaid ? tr("التجربة المجانية خلصت") : tr("اشتراكك متوقف")}</h1>
        <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
          {neverPaid
            ? tr("كل حاجة عملتها في متجرك محفوظة زي ما هي. فعّل اشتراكك وكمّل من مكان ما وقفت.")
            : tr("متجرك مش بيستقبل طلبات دلوقتي، بس كل بياناتك محفوظة. اشحن وهيرجع يشتغل فورًا.")}
        </p>

        <div className="mt-6 apple-card p-4 text-start">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] text-muted-foreground">{tr("باقتك")}</p>
              <p className="font-semibold">{trv(due?.plan?.name) ?? "—"}</p>
            </div>
            <p className="text-lg font-bold tabular-nums">
              {formatMoney(price)} <span className="text-[15px] font-normal text-muted-foreground">/ {cycleWord}</span>
            </p>
          </div>
          <dl className="mt-3 space-y-1.5 border-t border-border pt-3 text-[15px]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{tr("رصيدك")}</dt>
              <dd className="font-medium tabular-nums">{formatMoney(balance)}</dd>
            </div>
            {shortfall > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{tr("ناقصك")}</dt>
                <dd className="font-medium tabular-nums text-(--sys-orange)">{formatMoney(shortfall)}</dd>
              </div>
            )}
          </dl>
          {shortfall > 0 && store?.autoRenew && (
            <p className="mt-3 text-[13px] text-muted-foreground">{tr("أول ما الرصيد يوصل، الاشتراك بيتفعّل لوحده.")}</p>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <Button asChild size="lg" className="w-full gap-2">
            <Link href={shortfall > 0 ? `/balance/topup?amount=${Math.ceil(shortfall / 100)}` : "/change-plan"}>
              <Wallet className="size-4" />
              {shortfall > 0 ? tr("اشحن {0} وفعّل", formatMoney(shortfall)) : tr("فعّل اشتراكك من الرصيد")}
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/change-plan">{tr("قارن الباقات واختار")}</Link>
          </Button>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-[13px] text-muted-foreground">
          <MessageCircle className="size-3.5" />
          {tr("محتاج مساعدة؟")}
          <Link href="/support" className="font-medium text-primary underline-offset-2 hover:underline">
            {tr("كلّم الدعم")}
          </Link>
        </p>
      </div>
    </div>
  );
}

/** A team member can't pay for the store: they're told who can, and nothing of its billing. */
async function MemberNotice({ storeId }: { storeId: string }) {
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { name: true } });
  return (
    <div dir={tdir()} className="flex min-h-[calc(100vh-120px)] flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-(--sys-orange)/10 text-(--sys-orange)">
          <PauseCircle className="size-8" />
        </div>
        <h1 className="text-2xl font-bold">{tr("اشتراك المتجر متوقف")}</h1>
        <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
          {tr("متجر {0} مش بيستقبل طلبات دلوقتي، وبياناته كلها محفوظة. صاحب المتجر لازم يجدد الاشتراك عشان ترجعوا تشتغلوا عليه.", store?.name ?? "")}
        </p>
      </div>
    </div>
  );
}
