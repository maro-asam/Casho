import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ExternalLink, Mail, MessageCircle, RefreshCcw, RotateCw } from "lucide-react";

import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isDemoEmail } from "@/lib/demo-stores/where";
import { requireAdminPage } from "@/lib/admin/page-guard";
import {
  adminActivateStoreSubscriptionAction,
  adminCancelStoreSubscriptionAction,
  adminRefreshStoreSubscriptionStatusAction,
  adminRenewStoreSubscriptionAction,
  adminResumeStoreSubscriptionAutoRenewAction,
  adminSetPoweredByRemovalAction,
} from "@/actions/admin/admin-store.actions";
import { StatusText } from "@/components/saas-page";
import { Button } from "@/components/ui/button";
import { storePublicUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import { ActionButton } from "../../_components/action-button";
import { BackLink, Fields, KpiStrip, Panel, PanelEmpty, th, theadRow } from "../../_components/admin-ui";
import {
  ROLE_META,
  SERVICE_STATUS_META,
  SUBSCRIPTION_META,
  SUPPORT_STATUS_META,
  TOPUP_METHOD_LABELS,
  TOPUP_STATUS_META,
  TX_TYPE_META,
  fmtDate,
  fmtDateTime,
  fmtMoney,
  fmtNum,
  fmtRelative,
} from "../../_lib/format";
import { AssignPlanDialog, BalanceForm, ExtendSubscriptionDialog } from "./_components/store-manage";
import { adminDeleteStoreAction } from "@/actions/admin/admin-delete.actions";
import { getStoreDeletionBlockers, ownerDeletedWithStore } from "@/lib/admin/deletion";
import { DangerDelete } from "../../_components/danger-delete";
import { tr, bilingual } from "@/lib/i18n/dashboard";

type PageProps = { params: Promise<{ storeSlug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await requireAdminPage(); // the title names the account / store
  const { storeSlug } = await params;
  const store = await prisma.store.findUnique({ where: { slug: storeSlug }, select: { name: true } });
  return { title: store?.name ?? tr("متجر") };
}

const AUDIT_LABELS: Record<string, string> = {
  get admin_subscription_extended() { return tr("مد مجاني للاشتراك"); },
  get admin_plan_assigned() { return tr("الأدمن غيّر الباقة"); },
  get subscription_upgraded() { return tr("ترقية الباقة"); },
  get subscription_downgraded() { return tr("تخفيض الباقة"); },
  get subscription_selected() { return tr("اختيار باقة"); },
  get subscription_activated() { return tr("تفعيل الاشتراك"); },
  get subscription_cycle_changed() { return tr("تغيير دورة الدفع"); },
  get subscription_canceled() { return tr("إلغاء الاشتراك"); },
};

export default async function AdminStoreDetailsPage({ params }: PageProps) {
  const { storeSlug } = await params;
  const viewer = await requireAdminPage();

  const store = await prisma.store.findUnique({
    where: { slug: storeSlug },
    select: {
      id: true,
      name: true,
      slug: true,
      balance: true,
      monthlyPrice: true,
      billingCycle: true,
      autoRenew: true,
      subscriptionStatus: true,
      subscriptionEndsAt: true,
      gracePeriodEndsAt: true,
      trialEndDate: true,
      onboardingCompleted: true,
      businessCategory: true,
      customDomain: true,
      customDomainStatus: true,
      showPoweredByCasho: true,
      poweredByRemovalEnabled: true,
      createdAt: true,
      planId: true,
      plan: { select: { name: true } },
      user: { select: { id: true, name: true, email: true, phone_number: true, role: true, createdAt: true, emailVerified: true } },
      _count: { select: { products: true, orders: true, customers: true, members: true } },
      balanceTransactions: { orderBy: { createdAt: "desc" }, take: 12 },
      topupRequests: { orderBy: { createdAt: "desc" }, take: 5 },
      serviceRequests: { orderBy: { createdAt: "desc" }, take: 5, select: { id: true, serviceTitle: true, status: true, createdAt: true } },
      supportRequests: { orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, status: true, createdAt: true } },
    },
  });

  if (!store) notFound();

  const [gmv, plans, audit, deleteBlockers, ownerGoesToo] = await Promise.all([
    prisma.order.aggregate({ where: { storeId: store.id, status: { not: "CANCELED" } }, _sum: { total: true } }),
    prisma.plan.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, monthlyPrice: true, yearlyPrice: true, isActive: true } }),
    prisma.planAuditLog.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, action: true, note: true, createdAt: true, actor: { select: { name: true, email: true } } },
    }),
    getStoreDeletionBlockers(store.id),
    ownerDeletedWithStore(store.id, viewer.id, viewer.role === UserRole.SUPER_ADMIN),
  ]);

  const now = new Date();
  const meta = SUBSCRIPTION_META[store.subscriptionStatus];
  const enoughForRenewal = store.balance >= store.monthlyPrice;
  const hasSubscription = !!store.subscriptionEndsAt;
  const isDemo = isDemoEmail(store.user.email);
  const storeUrl = storePublicUrl(store);
  const whatsapp = store.user.phone_number?.replace(/[^\d]/g, "");
  const cycleWord = store.billingCycle === "YEARLY" ? tr("سنوي") : tr("شهري");

  return (
    <div className="space-y-6">
      {isDemo ? <BackLink href="/admin/demo-stores">{tr("متاجر تجريبية")}</BackLink> : <BackLink href="/admin/stores">{tr("كل المتاجر")}</BackLink>}

      {/* Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{store.name}</h1>
            {isDemo && <StatusText tone="neutral">{tr("تجريبي")}</StatusText>}
            <StatusText tone={meta.tone}>{meta.label}</StatusText>
            {store.plan && <StatusText tone="neutral">{store.plan.name} · {cycleWord}</StatusText>}
          </div>
          <p className="text-[15px] text-muted-foreground">
            <a href={storeUrl} target="_blank" rel="noreferrer" className="font-mono hover:text-foreground hover:underline" dir="ltr">
              {storeUrl.replace(/^https?:\/\//, "")}
            </a>
            {" · "}{tr("اتعمل")} {fmtDate(store.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`mailto:${store.user.email}`}>
              <Mail className="size-3.5" />
              {tr("راسل المالك")}
            </a>
          </Button>
          {whatsapp && (
            <Button asChild variant="outline" size="sm">
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
                <MessageCircle className="size-3.5" />
                {tr("واتساب")}
              </a>
            </Button>
          )}
          <Button asChild size="sm">
            <a href={storeUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="size-3.5" />
              {tr("زيارة المتجر")}
            </a>
          </Button>
        </div>
      </header>

      <KpiStrip
        items={[
          { label: tr("الرصيد"), value: fmtMoney(store.balance), hint: enoughForRenewal ? tr("يكفي التجديد الجاي") : tr("ناقص {0} للتجديد", fmtMoney(store.monthlyPrice - store.balance)) },
          {
            label: store.subscriptionEndsAt && store.subscriptionEndsAt < now ? tr("انتهى الاشتراك") : tr("ينتهي الاشتراك"),
            value: fmtDate(store.subscriptionEndsAt),
            hint: store.subscriptionEndsAt ? fmtRelative(store.subscriptionEndsAt, now) : tr("لسه ماتفعلش"),
          },
          { label: tr("سعر التجديد"), value: fmtMoney(store.monthlyPrice), hint: tr("{0} · التجديد التلقائي {1}", cycleWord, store.autoRenew ? tr("شغال") : tr("متوقف")) },
          { label: tr("مبيعات المتجر"), value: fmtMoney(gmv._sum.total ?? 0), hint: tr("{0} طلب · {1} منتج", fmtNum(store._count.orders), fmtNum(store._count.products)) },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Panel
            title={tr("الاشتراك")}
            description={
              store.subscriptionStatus === "GRACE_PERIOD" && store.gracePeriodEndsAt
                ? tr("في فترة السماح لحد {0}.", fmtDateTime(store.gracePeriodEndsAt))
                : tr("التجديد بيخصم سعر الفترة من رصيد المتجر. المد المجاني مش بيخصم حاجة.")
            }
          >
            <div className="flex flex-wrap gap-2">
              {hasSubscription ? (
                <ActionButton
                  action={adminRenewStoreSubscriptionAction.bind(null, store.id)}
                  variant="default"
                  disabled={!enoughForRenewal}
                  confirm={{
                    title: tr("تجديد الاشتراك من الرصيد؟"),
                    description: tr("هيتخصم {0} من رصيد المتجر ({1}) وتتمد الفترة {2}.", fmtMoney(store.monthlyPrice), fmtMoney(store.balance), cycleWord === "سنوي" ? tr("سنة") : tr("شهر")),
                    confirmLabel: tr("جدّد"),
                  }}
                >
                  <RotateCw className="size-3.5" />
                  {tr("جدّد من الرصيد")}
                </ActionButton>
              ) : (
                <ActionButton
                  action={adminActivateStoreSubscriptionAction.bind(null, store.id)}
                  variant="default"
                  disabled={!enoughForRenewal}
                  confirm={{
                    title: tr("تفعيل أول اشتراك؟"),
                    description: tr("هيتخصم {0} من رصيد المتجر ويبدأ اشتراك {1}.", fmtMoney(store.monthlyPrice), cycleWord),
                    confirmLabel: tr("فعّل"),
                  }}
                >
                  <RotateCw className="size-3.5" />
                  {tr("فعّل من الرصيد")}
                </ActionButton>
              )}
              <ExtendSubscriptionDialog storeId={store.id} />
              <AssignPlanDialog
                storeId={store.id}
                plans={plans}
                currentPlanId={store.planId}
                currentCycle={store.billingCycle}
              />
              <ActionButton action={adminRefreshStoreSubscriptionStatusAction.bind(null, store.id)} variant="ghost">
                <RefreshCcw className="size-3.5" />
                {tr("راجع الحالة")}
              </ActionButton>
              {store.autoRenew ? (
                <ActionButton
                  action={adminCancelStoreSubscriptionAction.bind(null, store.id)}
                  variant="destructive"
                  className="ms-auto"
                  confirm={{
                    title: tr("إلغاء اشتراك المتجر؟"),
                    description: tr("الاشتراك هيتلغي والتجديد التلقائي هيقف فورًا، والمتجر هيوقف عن العملاء. التاجر يقدر يرجعه بعدين."),
                    confirmLabel: tr("ألغِ الاشتراك"),
                    destructive: true,
                  }}
                >
                  {bilingual({ ar: "إلغاء الاشتراك", en: "Cancel subscription" })}
                </ActionButton>
              ) : (
                <ActionButton action={adminResumeStoreSubscriptionAutoRenewAction.bind(null, store.id)} className="ms-auto">
                  {tr("شغّل التجديد التلقائي")}
                </ActionButton>
              )}
            </div>
            {!enoughForRenewal && (
              <p className="mt-3 text-[13px] text-muted-foreground">{tr("التجديد من الرصيد مقفول لأن الرصيد أقل من سعر التجديد. اشحن الأول أو استخدم المد المجاني.")}</p>
            )}
          </Panel>

          <Panel title={tr("الرصيد")} description={tr("كل عملية بتتسجل في دفتر المتجر وبتظهر للتاجر.")}>
            <BalanceForm storeId={store.id} balance={store.balance} />
          </Panel>

          <Panel
            title={tr("الحركات المالية")}
            flush
            actions={
              <Link href={`/admin/transactions?q=${encodeURIComponent(store.slug)}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                {tr("كل الحركات")} <ArrowUpRight className="size-3" />
              </Link>
            }
          >
            {store.balanceTransactions.length === 0 ? (
              <PanelEmpty>{tr("مفيش حركات على الرصيد لسه.")}</PanelEmpty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[15px]">
                  <thead>
                    <tr className={theadRow}>
                      <th className={cn(th, "ps-4")}>{tr("النوع")}</th>
                      <th className={cn(th, "hidden sm:table-cell")}>{tr("ملاحظة")}</th>
                      <th className={cn(th, "text-end")}>{tr("المبلغ")}</th>
                      <th className={cn(th, "hidden text-end md:table-cell")}>{tr("بعد العملية")}</th>
                      <th className={cn(th, "pe-4 text-end")}>{tr("التاريخ")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {store.balanceTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 ps-4">
                          <StatusText tone={TX_TYPE_META[tx.type].tone}>{TX_TYPE_META[tx.type].label}</StatusText>
                        </td>
                        <td className="hidden max-w-64 truncate py-3 text-muted-foreground sm:table-cell" title={tx.note ?? undefined}>
                          {tx.note ?? "—"}
                        </td>
                        <td className={cn("py-3 text-end font-medium tabular-nums", tx.amount > 0 && "text-(--sys-green)")}>
                          {/* The sign stays before the number in both languages; the cell itself aligns with the page. */}
                          <span dir="ltr">
                            {tx.amount > 0 ? "+" : ""}
                            {fmtMoney(tx.amount)}
                          </span>
                        </td>
                        <td className="hidden py-3 text-end tabular-nums text-muted-foreground md:table-cell">{fmtMoney(tx.balanceAfter)}</td>
                        <td className="py-3 pe-4 text-end text-[13px] text-muted-foreground">{fmtDateTime(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel
            title={tr("طلبات الشحن")}
            flush
            actions={
              <Link href={`/admin/topup-requests?q=${encodeURIComponent(store.slug)}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                {tr("كل الطلبات")} <ArrowUpRight className="size-3" />
              </Link>
            }
          >
            {store.topupRequests.length === 0 ? (
              <PanelEmpty>{tr("المتجر مبعتش طلبات شحن.")}</PanelEmpty>
            ) : (
              <ul className="divide-y divide-border">
                {store.topupRequests.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[15px]">
                    <div className="flex items-center gap-2">
                      <StatusText tone={TOPUP_STATUS_META[r.status].tone}>{TOPUP_STATUS_META[r.status].label}</StatusText>
                      <span className="text-muted-foreground">{TOPUP_METHOD_LABELS[r.method]}</span>
                    </div>
                    <div className="text-end">
                      <p className="font-medium tabular-nums">{fmtMoney(r.amount)}</p>
                      <p className="text-[13px] text-muted-foreground">{fmtRelative(r.createdAt, now)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <Panel
            title={tr("المالك")}
            actions={
              <Link href={`/admin/users/${store.user.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                {tr("صفحة المستخدم")} <ArrowUpRight className="size-3" />
              </Link>
            }
          >
            <Fields
              rows={[
                { label: tr("الاسم"), value: store.user.name ?? "—" },
                { label: tr("البريد"), value: store.user.email, ltr: true },
                { label: tr("الموبايل"), value: store.user.phone_number ?? "—", ltr: true },
                { label: tr("الدور"), value: <StatusText tone={ROLE_META[store.user.role].tone}>{ROLE_META[store.user.role].label}</StatusText> },
                { label: tr("البريد متأكد"), value: store.user.emailVerified ? tr("أيوه") : tr("لأ") },
                { label: bilingual({ ar: "سجّل", en: "Joined" }), value: fmtDate(store.user.createdAt) },
              ]}
            />
          </Panel>

          <Panel title={tr("تفاصيل المتجر")}>
            <Fields
              rows={[
                { label: tr("الرابط"), value: store.slug, ltr: true },
                { label: tr("دومين مخصص"), value: store.customDomain ? `${store.customDomain} (${store.customDomainStatus})` : "—", ltr: !!store.customDomain },
                { label: tr("النشاط"), value: store.businessCategory ?? "—" },
                { label: tr("الإعداد الأولي"), value: store.onboardingCompleted ? tr("خلص") : tr("لسه") },
                { label: tr("نهاية التجربة"), value: fmtDate(store.trialEndDate) },
                { label: tr("العملاء"), value: fmtNum(store._count.customers) },
                { label: tr("أعضاء الفريق"), value: fmtNum(store._count.members) },
              ]}
            />
            <div className="mt-4 flex items-center justify-between gap-3 rounded-[12px] bg-(--fill-3) p-3">
              <div>
                <p className="text-[15px] font-medium">{tr("علامة Powered by Casho")}</p>
                <p className="text-[13px] text-muted-foreground">{store.poweredByRemovalEnabled ? tr("مسموح للتاجر يخفيها") : tr("ظاهرة في فوتر المتجر")}</p>
              </div>
              <ActionButton
                action={adminSetPoweredByRemovalAction.bind(null, store.id, !store.poweredByRemovalEnabled)}
                confirm={{
                  title: store.poweredByRemovalEnabled ? tr("ترجّع العلامة؟") : tr("تشيل العلامة؟"),
                  description: store.poweredByRemovalEnabled
                    ? tr("العلامة هترجع تظهر في فوتر المتجر والتاجر مش هيقدر يخفيها.")
                    : tr("العلامة هتختفي من فوتر المتجر فورًا."),
                }}
              >
                {store.poweredByRemovalEnabled ? tr("رجّعها") : tr("شيلها")}
              </ActionButton>
            </div>
          </Panel>

          <Panel title={tr("طلبات الخدمات والدعم")} flush>
            {store.serviceRequests.length + store.supportRequests.length === 0 ? (
              <PanelEmpty>{tr("مفيش طلبات من المتجر ده.")}</PanelEmpty>
            ) : (
              <ul className="divide-y divide-border text-[15px]">
                {store.serviceRequests.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <Link href={`/admin/service-requests?q=${encodeURIComponent(store.slug)}`} className="min-w-0 truncate hover:underline">
                      {tr("خدمة: {0}", r.serviceTitle)}
                    </Link>
                    <StatusText tone={SERVICE_STATUS_META[r.status].tone}>{SERVICE_STATUS_META[r.status].label}</StatusText>
                  </li>
                ))}
                {store.supportRequests.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <Link href={`/admin/support-requests?q=${encodeURIComponent(store.slug)}`} className="min-w-0 truncate hover:underline">
                      {tr("دعم: {0}", r.title)}
                    </Link>
                    <StatusText tone={SUPPORT_STATUS_META[r.status].tone}>{SUPPORT_STATUS_META[r.status].label}</StatusText>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={tr("سجل الباقة والاشتراك")} flush>
            {audit.length === 0 ? (
              <PanelEmpty>{tr("مفيش تغييرات مسجلة.")}</PanelEmpty>
            ) : (
              <ol className="divide-y divide-border text-[15px]">
                {audit.map((a) => (
                  <li key={a.id} className="px-4 py-2.5">
                    <p className="font-medium">{AUDIT_LABELS[a.action] ?? a.action}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {a.actor ? (a.actor.name ?? a.actor.email) : tr("النظام")} · {fmtRelative(a.createdAt, now)}
                    </p>
                    {a.note && <p className="mt-0.5 text-[13px]">{a.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <DangerDelete
            noun={bilingual({ ar: "المتجر", en: "this store" })}
            confirmValue={store.slug}
            confirmLabel={tr("رابط المتجر")}
            blockers={deleteBlockers}
            canForce={viewer.role === UserRole.SUPER_ADMIN}
            forceConsequences={[
              tr("سجل الرصيد كله وعمولات المندوبين عليه — تقارير الإيرادات والأرباح والعمولات هتتحسب من غيره"),
              tr("الدومين اللي اشتراه من كاشو بيتفصل ويفضل على حساب كاشو في Vercel لحد ما يخلص"),
              tr("ملخص الفلوس اللي اتمسحت بيتسجل في سجل الأمان"),
            ]}
            alternative={tr("بدل الحذف: ألغِ الاشتراك من فوق — المتجر بيقف عن العملاء وسجله المالي بيفضل.")}
            consequences={[
              tr("{0} منتج و{1} طلب و{2} عميل", fmtNum(store._count.products), fmtNum(store._count.orders), fmtNum(store._count.customers)),
              tr("الفروع والمخزون ونقطة البيع والكوبونات والبانرات"),
              tr("ربط إنستجرام والدومين المخصص"),
              tr("صوره وملفاته المرفوعة (إلا اللي مستخدم في مكان تاني)"),
              ownerGoesToo
                ? tr("حساب المالك كمان (مالوش متاجر تانية) — وإيميله يقدر يسجّل من جديد")
                : tr("حساب المالك بيفضل موجود"),
              tr("حسابات الفريق اللي المتجر عملها"),
            ]}
            action={adminDeleteStoreAction.bind(null, store.id)}
            redirectTo="/admin/stores"
          />
        </div>
      </div>
    </div>
  );
}
