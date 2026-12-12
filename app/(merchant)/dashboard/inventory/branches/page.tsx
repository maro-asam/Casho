import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, Clock, Receipt, Store, XCircle } from "lucide-react";

import { GetBranchPricingAction, GetBranchesAction } from "@/actions/inventory/branches.actions";
import { LargeTitle, StatusText, Tag, Unavailable, appleButton } from "@/components/saas-page";
import { billingAllowsActive, billingState, needsPayment } from "@/lib/branches/pricing";
import { getDashboardContext } from "@/lib/store/store-guard";
import { can } from "@/lib/store/permissions";
import { cn } from "@/lib/utils";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { BranchActions, type BranchRowView } from "./_components/BranchActions";
import { NewBranchDialog } from "./_components/NewBranchDialog";
import { BILLING_STATE_META, egp, priceLine, shortDate } from "./_components/branch-meta";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("الفروع") };
}

const nf = lazyIntl.number();

const PAYMENT_NOTICE = {
  success: { icon: CheckCircle2, tone: "text-(--sys-green)", get title() { return tr("الدفع اتأكد"); }, get body() { return tr("الفرع اتدفع واشتغل. لو لسه شايفه مستني، حدّث الصفحة بعد ثواني."); } },
  pending: { icon: Clock, tone: "text-(--sys-orange)", get title() { return tr("مستنيين تأكيد الدفع"); }, get body() { return tr("أول ما Kashier يأكد الدفع الفرع بيشتغل لوحده، وهيوصلك إشعار."); } },
  failed: { icon: XCircle, tone: "text-(--sys-red)", get title() { return tr("الدفع ما تمّش"); }, get body() { return tr("ما اتخصمش منك حاجة. تقدر تجرّب تاني من زرار «ادفع»."); } },
  invalid: { icon: XCircle, tone: "text-(--sys-red)", get title() { return tr("مش قادرين نأكد الدفع"); }, get body() { return tr("لو اتخصم منك مبلغ هيتراجع خلال ساعة ويتضاف لرصيدك. لو ما اتضافش كلّم الدعم."); } },
} as const;

export default async function BranchesPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const ctx = await getDashboardContext();
  const isOwner = !!ctx?.isOwner;
  const canEdit = can(ctx, "branches.edit");

  const [branches, pricing] = await Promise.all([GetBranchesAction(), isOwner ? GetBranchPricingAction() : Promise.resolve(null)]);
  const now = new Date();

  const rows = branches.map((b) => {
    const billing = { isDefault: b.isDefault, billingStatus: b.billingStatus, billingInterval: b.billingInterval, paidUntil: b.paidUntil };
    const view: BranchRowView = {
      id: b.id,
      name: b.name,
      address: b.address,
      phone: b.phone,
      isDefault: b.isDefault,
      isActive: b.isActive,
      canActivate: billingAllowsActive(billing, now),
      needsPayment: needsPayment(billing, now),
      price: b.billingPrice ?? pricing?.price ?? 0,
      interval: b.billingInterval ?? pricing?.interval ?? null,
      billed: b.billingStatus !== "FREE",
    };
    return { ...b, view, state: billingState(billing, now) };
  });

  const active = rows.filter((r) => r.isActive).length;
  const waiting = rows.filter((r) => r.view.needsPayment).length;
  const paymentParam = typeof params?.payment === "string" ? params.payment : undefined;
  const notice = paymentParam && paymentParam in PAYMENT_NOTICE ? PAYMENT_NOTICE[paymentParam as keyof typeof PAYMENT_NOTICE] : null;
  const wallet = pricing ? { balance: pricing.balance, cardAvailable: pricing.cardAvailable, minCard: pricing.minCard } : { balance: 0, cardAvailable: false, minCard: 0 };

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        eyebrow={
          <Link href="/inventory" className="text-[15px] text-primary hover:underline">
            {tr("المخزون")}
          </Link>
        }
        title={tr("الفروع")}
        subtitle={
          isOwner
            ? tr("كل فرع ليه مخزونه وورديّاته ومبيعات الكاشير بتاعته. الفرع الرئيسي مع اشتراكك، وكل فرع إضافي بـ {0}.", pricing ? priceLine(pricing.price, pricing.interval) : "")
            : tr("الفروع اللي بتشتغل فيها.")
        }
        actions={
          isOwner && pricing ? (
            <>
              <Link href="/inventory/branches/billing" className={appleButton.gray}>
                <Receipt className="size-4 text-muted-foreground" />
                {tr("مدفوعات الفروع")}
              </Link>
              <NewBranchDialog pricing={pricing} />
            </>
          ) : null
        }
      />

      {notice && (
        <div className="apple-card flex items-start gap-3 px-5 py-4" role="status">
          <notice.icon className={cn("mt-0.5 size-5 shrink-0", notice.tone)} strokeWidth={1.8} />
          <div className="space-y-0.5">
            <p className="text-[15px] font-semibold">{notice.title}</p>
            <p className="text-[13px] text-muted-foreground">{notice.body}</p>
          </div>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-border/60 lg:grid-cols-4">
        <Stat label={tr("الفروع")} value={nf.format(rows.length)} hint={tr("{0} شغال", nf.format(active))} />
        <Stat label={tr("ورديات مفتوحة")} value={nf.format(rows.reduce((n, r) => n + r._count.shifts, 0))} hint={tr("في كل الفروع")} />
        {isOwner && pricing ? (
          <>
            <Stat label={tr("مستني الدفع")} value={nf.format(waiting)} hint={waiting ? tr("مش هيشتغل غير بعد الدفع") : tr("كل الفروع مدفوعة")} />
            <Stat label={tr("رصيدك")} value={egp(pricing.balance)} hint={tr("الرسوم بتتخصم منه")} href="/balance" />
          </>
        ) : (
          <Stat label={tr("أصناف في المخزون")} value={nf.format(rows.reduce((n, r) => n + r._count.inventory, 0))} hint={tr("في فروعك")} />
        )}
      </dl>

      <section className="apple-card overflow-hidden">
        {rows.length === 0 ? (
          <Unavailable
            icon={Store}
            title={tr("مفيش فروع لسه")}
            description={tr("ضيف فرع عشان تتابع مخزون ومبيعات كل مكان لوحده.")}
            action={isOwner && pricing ? <NewBranchDialog pricing={pricing} triggerClassName={appleButton.tinted} /> : null}
          />
        ) : (
          <ul className="apple-rows [--row-inset:72px]">
            {rows.map((b) => {
              const meta = b.state ? BILLING_STATE_META[b.state] : null;
              const details = [b.address, b.phone].filter(Boolean).join(" · ");
              return (
                <li key={b.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-11 shrink-0 place-items-center rounded-full text-[17px] font-semibold",
                      b.isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                    )}
                  >
                    <Store className="size-5" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-5">
                      <span className="truncate">{b.name}</span>
                      {b.isDefault && <Tag tone="accent">{tr("الرئيسي")}</Tag>}
                      {isOwner && meta && <Tag tone={meta.tone}>{meta.label}</Tag>}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {[
                        details,
                        tr("{0} صنف", nf.format(b._count.inventory)),
                        b._count.members ? tr("{0} من الفريق", nf.format(b._count.members)) : null,
                        b._count.shifts ? tr("{0} وردية مفتوحة", nf.format(b._count.shifts)) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {isOwner && b.view.billed && (
                      <p className="truncate text-[12px] text-(--label-3)">
                        {b.state === "active" && b.paidUntil
                          ? tr("{0} · بيتجدد {1}", priceLine(b.view.price, b.view.interval), shortDate(b.paidUntil))
                          : b.state === "canceled" && b.paidUntil
                            ? tr("مدفوع لحد {0} · التجديد متوقف", shortDate(b.paidUntil))
                            : priceLine(b.view.price, b.view.interval)}
                      </p>
                    )}
                  </div>
                  <div className="hidden w-20 shrink-0 text-end sm:block">
                    <StatusText tone={b.isActive ? "success" : "neutral"}>{b.isActive ? tr("شغال") : tr("موقوف")}</StatusText>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <BranchActions branch={b.view} isOwner={isOwner} canEdit={canEdit} wallet={wallet} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {isOwner && (
        <p className="px-1 text-[13px] leading-5 text-muted-foreground">
          {tr("مين من فريقك يشتغل في أنهي فرع بتحدده من")}{" "}
          <Link href="/team" className="text-primary hover:underline">
            {tr("الفريق")}
          </Link>
          {tr(". الفرع اللي عليه حركات أو مدفوعات بيتقفل بدل ما يتمسح عشان السجل يفضل محفوظ.")}
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, hint, href }: { label: string; value: string; hint: string; href?: string }) {
  const body = (
    <>
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-[28px] leading-[34px] font-bold tabular-nums">{value}</dd>
      <dd className="text-[12px] text-muted-foreground">{hint}</dd>
    </>
  );
  return href ? (
    <Link href={href} className="flex flex-col bg-card px-5 py-4 transition-colors hover:bg-muted/40">
      {body}
    </Link>
  ) : (
    <div className="flex flex-col bg-card px-5 py-4">{body}</div>
  );
}
