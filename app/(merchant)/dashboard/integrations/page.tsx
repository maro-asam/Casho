import { Metadata } from "next";
import Link from "next/link";
import { Camera, MessageSquare, Phone, Music2, Sparkles, ShoppingBag, ShoppingBasket } from "lucide-react";
import { appleButton, StatusText } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import DashboardSectionHeader from "@/app/(merchant)/_components/main/DashboardSectionHeader";
import { GetInstagramStatsAction } from "@/actions/instagram/instagram.actions";
import { INSTAGRAM_ORDERS_ENABLED } from "@/lib/instagram/feature";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return {
  title: tr("التكاملات"),
};
}

const PLATFORMS = [
  {
    id: "instagram",
    get name() { return tr("انستجرام"); },
    get description() { return tr("اكتشاف الطلبات من محادثات DM تلقائياً بالذكاء الاصطناعي"); },
    icon: Camera,
    href: "/instagram",
    available: INSTAGRAM_ORDERS_ENABLED,
    get badge() { return INSTAGRAM_ORDERS_ENABLED ? tr("متاح") : tr("قريباً"); },
    tint: "bg-(--sys-indigo)/12 text-(--sys-indigo)",
  },
  {
    id: "shopify",
    get name() { return tr("استيراد من Shopify"); },
    get description() { return tr("انقل منتجاتك وعملاءك وطلباتك من متجرك على Shopify لـ Casho"); },
    icon: ShoppingBag,
    href: "/integrations/shopify",
    available: true,
    get badge() { return tr("متاح"); },
    tint: "bg-(--sys-green)/12 text-(--sys-green)",
  },
  {
    id: "woocommerce",
    get name() { return tr("استيراد من WooCommerce"); },
    get description() { return tr("انقل منتجاتك وعملاءك وطلباتك من موقعك على WooCommerce لـ Casho"); },
    icon: ShoppingBasket,
    href: "/integrations/woocommerce",
    available: true,
    get badge() { return tr("متاح"); },
    tint: "bg-(--sys-indigo)/12 text-(--sys-indigo)",
  },
  {
    id: "facebook",
    name: "Facebook Messenger",
    get description() { return tr("ربط حسابك التجاري على Facebook لاستقبال وتحليل طلبات الرسائل"); },
    icon: MessageSquare,
    href: "/integrations/facebook",
    available: false,
    get badge() { return tr("قريباً"); },
    tint: "bg-primary/10 text-primary",
  },
  {
    id: "whatsapp",
    get name() { return tr("واتساب"); },
    get description() { return tr("تحويل محادثات واتساب التجاري إلى طلبات تلقائياً"); },
    icon: Phone,
    href: "/integrations/whatsapp",
    available: false,
    get badge() { return tr("قريباً"); },
    tint: "bg-(--sys-green)/12 text-(--sys-green)",
  },
  {
    id: "tiktok",
    get name() { return tr("تيك توك"); },
    get description() { return tr("اكتشاف الطلبات من تعليقات ورسائل TikTok Shop"); },
    icon: Music2,
    href: "/integrations/tiktok",
    available: false,
    get badge() { return tr("قريباً"); },
    tint: "bg-muted text-muted-foreground",
  },
];

export default async function IntegrationsPage() {
  await loadDashboardLocale();
  const stats = await GetInstagramStatsAction();
  const igConnected = !!stats?.connection;
  const pendingCount = stats?.pendingCount ?? 0;

  return (
    <div className="space-y-6" dir={tdir()}>
      <DashboardSectionHeader
        title={tr("التكاملات")}
        description={tr("ربط قنوات التواصل الاجتماعي لاكتشاف الطلبات تلقائياً بالذكاء الاصطناعي")}
      />

      {INSTAGRAM_ORDERS_ENABLED && igConnected && pendingCount > 0 && (
        <section className="apple-card flex flex-wrap items-center gap-3 p-4 sm:px-5">
          <Sparkles className="size-5 shrink-0 text-(--sys-orange)" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">{tr("{0} طلب مقترح من انستجرام يحتاج مراجعة", pendingCount)}</p>
            <p className="text-[13px] text-muted-foreground">{tr("اكتشفها الذكاء الاصطناعي تلقائياً")}</p>
          </div>
          <Link href="/instagram?status=PENDING" className={appleButton.tinted}>
            {tr("مراجعة")}
          </Link>
        </section>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {PLATFORMS.map((platform) => {
          const Icon = platform.icon;
          const isConnected = platform.id === "instagram" && igConnected;
          return (
            <li key={platform.id} className="apple-card flex flex-col gap-4 p-5">
              <div className="flex items-start gap-3">
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-[12px]", platform.tint)}>
                  <Icon className="size-[22px]" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] leading-[22px] font-semibold">{platform.name}</h2>
                  <p className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{platform.description}</p>
                </div>
              </div>
              <div className="mt-auto flex min-h-9 items-center justify-between gap-3">
                <StatusText tone={isConnected || platform.available ? "success" : "neutral"}>{platform.badge}</StatusText>
                {platform.available && (
                  <Link href={platform.href} className={isConnected ? appleButton.tinted : cn(appleButton.filled, "h-9 px-4")}>
                    {isConnected ? tr("الإعدادات") : tr("ابدأ الآن")}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="px-1 text-[13px] leading-[18px] text-muted-foreground">
        <strong className="font-semibold text-foreground">{tr("الرؤية:")}</strong>{" "}
        {tr("Casho يتطور ليصبح نظام تشغيل للتجارة الاجتماعية عبر جميع منصات التواصل الاجتماعي — انستجرام، Facebook، واتساب، وتيك توك — كلها في مكان واحد بالذكاء الاصطناعي.")}
      </p>
    </div>
  );
}
