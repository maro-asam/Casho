import { Metadata } from "next";
import Link from "next/link";
import { AtSign, ChevronLeft, ExternalLink, Globe, Languages, Mail, PauseCircle, Scale, ShieldCheck, Store, Truck, Users, UserX } from "lucide-react";

import { prisma } from "@/lib/prisma";

import { LargeTitle, Row, Rows, Unavailable, appleButton } from "@/components/saas-page";
import { activeCustomDomain, buildStoreUrl, displayHost, storePublicUrl } from "@/helpers/BuildStoreURL";
import { SubdomainSwitch } from "../domain/_components/subdomain-switch";
import { Group, IconTile } from "./_components/settings-ui";
import StoreSettingsForm from "./_components/StoreSettingsForm";
import ActiveSessions from "./_components/ActiveSessions";
import LanguageSettings from "./_components/LanguageSettings";
import StoreLanguageSettings from "./_components/StoreLanguageSettings";
import StoreCurrencySettings from "./_components/StoreCurrencySettings";
import { toStoreCurrency } from "@/lib/store/currency";
import OrderEmailSettings from "./_components/OrderEmailSettings";
import StorePauseSettings from "./_components/StorePauseSettings";
import DeleteAccount from "./_components/DeleteAccount";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { GetActiveSessionsAction } from "@/actions/auth/sessions.actions";
import { getDashboardContext } from "@/lib/store/store-guard";
import { can } from "@/lib/store/permissions";
import { ACCOUNT_DELETION_TITLE, OPEN_DELETION_STATUSES } from "@/lib/account-deletion";
import { isPaused } from "@/lib/store/pause";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return {
  title: tr("إعدادات المتجر"),
  description: tr("تخصيص إعدادات المتجر والهوية البصرية وروابط التواصل"),
};
}

export default async function SettingsRoute() {
  await loadDashboardLocale();
  const userId = await requireUserId();
  const ctx = await getDashboardContext();
  const [sessions, deletionRequest, me] = await Promise.all([
    GetActiveSessionsAction(),
    prisma.supportRequest.findFirst({
      where: { userId, title: ACCOUNT_DELETION_TITLE, status: { in: OPEN_DELETION_STATUSES } },
      select: { createdAt: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, managedByStoreId: true } }),
  ]);

  // The store this dashboard works in (a team member's is the owner's store).
  const isOwner = ctx?.isOwner ?? false;
  const canEdit = ctx ? can(ctx, "settings.edit") : false;
  const canView = canEdit || (ctx ? can(ctx, "settings.view") : false);
  const canSeeTeam = ctx ? can(ctx, "team.view") : false;

  const store = await prisma.store.findFirst({
    where: { id: ctx?.storeId ?? "00000000-0000-0000-0000-000000000000" },
    select: {
      id: true,
      name: true,
      slug: true,
      poweredByRemovalEnabled: true,
      customDomain: true,
      customDomainStatus: true,
      subdomainEnabled: true,
      user: { select: { email: true } },
      settings: {
        select: {
          id: true,
          storeId: true,
          shippingPrice: true,
          primaryColor: true,
          secondaryColor: true,
          whatsappNumber: true,
          tiktok: true,
          instagram: true,
          facebook: true,
          email: true,
          emailNewOrders: true,
          emailCustomerOrders: true,
          emailStoreAlerts: true,
          pausedUntil: true,
          pauseMessage: true,
          pauseCountdown: true,
          storeLanguage: true,
          storeCurrency: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!store) {
    return (
      <div dir={tdir()} className="apple-card">
        <Unavailable icon={Store} title={tr("لا يوجد متجر")} description={tr("يجب إنشاء متجر أولًا قبل تعديل الإعدادات.")} />
      </div>
    );
  }

  // The address merchants open/share — the custom domain once it's live.
  const storeUrl = storePublicUrl(store);
  const subdomainUrl = buildStoreUrl(store.slug);
  const liveDomain = activeCustomDomain(store);
  const nav = [
    canView && { id: "store", label: tr("بيانات المتجر"), icon: Store, tint: "bg-primary" },
    isOwner && { id: "domain", label: tr("دومين مخصص"), icon: Globe, tint: "bg-sky-500" },
    isOwner && { id: "policies", label: tr("السياسات القانونية"), icon: Scale, tint: "bg-(--sys-indigo)" },
    canEdit && { id: "shipping", label: tr("الشحن"), icon: Truck, tint: "bg-(--sys-orange)" },
    canEdit && { id: "contact", label: tr("روابط التواصل"), icon: AtSign, tint: "bg-(--sys-green)" },
    canEdit && { id: "pause", label: tr("إيقاف المتجر مؤقتًا"), icon: PauseCircle, tint: "bg-(--sys-orange)" },
    canEdit && { id: "emails", label: tr("إيميلات الطلبات"), icon: Mail, tint: "bg-(--sys-red)" },
    canEdit && { id: "store-language", label: tr("لغة المتجر"), icon: Languages, tint: "bg-(--sys-teal)" },
    { id: "language", label: tr("لغة لوحة التحكم"), icon: Languages, tint: "bg-(--sys-indigo)" },
    (isOwner || canSeeTeam) && { id: "team", label: tr("الفريق"), icon: Users, tint: "bg-(--sys-teal)" },
    { id: "security", label: tr("الجلسات النشطة"), icon: ShieldCheck, tint: "bg-(--sys-gray)" },
    !me?.managedByStoreId && { id: "delete-account", label: tr("حذف الحساب"), icon: UserX, tint: "bg-(--sys-red)" },
  ].filter((item) => item !== false);

  return (
    <div dir={tdir()} className="space-y-6">
      <LargeTitle
        title={canView ? tr("إعدادات المتجر") : tr("الإعدادات")}
        subtitle={canView ? tr("تخصيص إعدادات المتجر والهوية البصرية وروابط التواصل") : tr("لغة لوحة التحكم والأجهزة اللي فاتح منها حسابك.")}
      />

      <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* ── Sidebar: profile + section index (System Settings) ── */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="apple-card flex items-center gap-3 rounded-[14px] p-4">
            <span
              aria-hidden
              className="grid size-14 shrink-0 place-items-center rounded-full bg-linear-to-b from-primary/70 to-primary text-[24px] font-semibold text-primary-foreground uppercase"
            >
              {store.name.trim().charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-semibold">{store.name}</p>
              <a href={storeUrl} target="_blank" rel="noreferrer" dir="ltr" className="flex items-center gap-1 truncate text-[13px] text-primary rtl:justify-end">
                <span className="truncate">{storeUrl.replace(/^https?:\/\//, "")}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            </div>
          </div>

          <nav aria-label={tr("أقسام الإعدادات")} className="hidden lg:block">
            <ul className="apple-card apple-rows overflow-hidden rounded-[14px] [--row-inset:52px]">
              {nav.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`#${item.id}`}
                    className="flex min-h-11 items-center gap-3 px-3 py-2 text-[15px] transition-colors hover:bg-(--fill-3)/60"
                  >
                    <IconTile icon={item.icon} tint={item.tint} />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {isOwner && (
            <Link href="/builder" className={`${appleButton.tinted} hidden w-full lg:flex`}>
              {tr("تخصيص شكل المتجر")}
            </Link>
          )}
        </aside>

        {/* ── Content ─────────────────────────────────────────── */}
        <div className="min-w-0 max-w-3xl space-y-8">
          {canEdit ? (
            <StoreSettingsForm store={store} canRename={isOwner} />
          ) : (
            canView && <StoreSummary store={store} />
          )}
          {isOwner && (
            <>
            {/* Its own page (DNS steps, verification) — linked from here instead of the sidebar. */}
            <Group id="domain" title={tr("دومين مخصص")} inset={58}>
              <Link href="/domain" className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[15px] transition-colors hover:bg-(--fill-3)/60">
                <IconTile icon={Globe} tint="bg-sky-500" />
                <span className="min-w-0 flex-1 truncate">
                  {store.customDomain ? (
                    <span dir="ltr">{store.customDomain}</span>
                  ) : (
                    tr("اربط دومين خاص بيك بدل {0}", displayHost(subdomainUrl))
                  )}
                </span>
                <span className="shrink-0 text-[13px] text-muted-foreground">
                  {!store.customDomain
                    ? tr("ربط")
                    : store.customDomainStatus === "ACTIVE"
                      ? tr("شغال")
                      : store.customDomainStatus === "FAILED"
                        ? tr("فيه مشكلة")
                        : tr("مستني الإعداد")}
                </span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground/60 ltr:-scale-x-100" />
              </Link>
              {liveDomain && (
                <SubdomainSwitch subdomainHost={displayHost(subdomainUrl)} domain={liveDomain} initialEnabled={store.subdomainEnabled} />
              )}
            </Group>
            {/* Four long texts — their own page, linked from here like the domain. */}
            <Group id="policies" title={tr("السياسات القانونية")} inset={58}>
              <Link href="/policies" className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[15px] transition-colors hover:bg-(--fill-3)/60">
                <IconTile icon={Scale} tint="bg-(--sys-indigo)" />
                <span className="min-w-0 flex-1 truncate">{tr("الاسترجاع والشحن والخصوصية والشروط")}</span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground/60 ltr:-scale-x-100" />
              </Link>
            </Group>
            </>
          )}
          {canEdit && (
            <>
            <StorePauseSettings
              initial={{
                pausedUntil: isPaused(store.settings?.pausedUntil) ? store.settings.pausedUntil.toISOString() : null,
                pauseMessage: store.settings?.pauseMessage ?? null,
                pauseCountdown: store.settings?.pauseCountdown ?? true,
              }}
            />
            <OrderEmailSettings
              ownerEmail={store.user.email}
              initial={{
                emailNewOrders: store.settings?.emailNewOrders ?? true,
                emailCustomerOrders: store.settings?.emailCustomerOrders ?? true,
                emailStoreAlerts: store.settings?.emailStoreAlerts ?? true,
              }}
            />
            <StoreLanguageSettings storeId={store.id} initial={store.settings?.storeLanguage === "en" ? "en" : "ar"} />
            <StoreCurrencySettings storeId={store.id} initial={toStoreCurrency(store.settings?.storeCurrency)} />
            </>
          )}
          <LanguageSettings />
          {(isOwner || canSeeTeam) && (
            <Group id="team" title={tr("الفريق")} inset={58} footer={tr("الموظفين والمديرين وصلاحياتهم والفروع اللي بيشتغلوا فيها.")}>
              <Link href="/team" className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[15px] transition-colors hover:bg-(--fill-3)/60">
                <IconTile icon={Users} tint="bg-(--sys-teal)" />
                <span className="min-w-0 flex-1 truncate">{tr("إدارة الفريق والصلاحيات")}</span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground/60 ltr:-scale-x-100" />
              </Link>
            </Group>
          )}
          <ActiveSessions sessions={sessions} />
          {!me?.managedByStoreId && <DeleteAccount email={me?.email ?? store.user.email} pendingSince={deletionRequest?.createdAt ?? null} />}
        </div>
      </div>
    </div>
  );
}

type SummaryStore = {
  name: string;
  slug: string;
  settings: {
    whatsappNumber: string | null;
    email: string | null;
    shippingPrice: number;
    storeLanguage: string | null;
    storeCurrency: string | null;
    pausedUntil: Date | null;
  } | null;
};

/** settings.view without settings.edit: what the store is set to, nothing to change. */
function StoreSummary({ store }: { store: SummaryStore }) {
  const currency = toStoreCurrency(store.settings?.storeCurrency);
  return (
    <Group id="store" title={tr("بيانات المتجر")} footer={tr("بتشوف الإعدادات بس. تعديلها محتاج صلاحية «تعديل الإعدادات».")}>
      <Rows className="pb-0">
        <Row label={tr("اسم المتجر")}>{store.name}</Row>
        <Row label={tr("الرابط")}>
          <span dir="ltr">{store.slug}.casho.store</span>
        </Row>
        <Row label={tr("واتساب")}>
          <span dir="ltr">{store.settings?.whatsappNumber || "—"}</span>
        </Row>
        <Row label={tr("الإيميل")}>
          <span dir="ltr">{store.settings?.email || "—"}</span>
        </Row>
        {/* i18n-ignore: a language's name is written in that language. */}
        <Row label={tr("لغة المتجر")}>{store.settings?.storeLanguage === "en" ? "English" : "العربية"}</Row>
        <Row label={tr("العملة")}>
          <span dir="ltr">{currency}</span>
        </Row>
        <Row label={tr("الحالة")}>{isPaused(store.settings?.pausedUntil) ? tr("متوقف مؤقتًا") : tr("شغال")}</Row>
      </Rows>
    </Group>
  );
}
