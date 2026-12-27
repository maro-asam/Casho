import type { Metadata } from "next";
import { Music2 } from "lucide-react";

import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { ComingSoonIntegration } from "../_components/ComingSoonIntegration";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("تيك توك") };
}

export default async function TikTokIntegrationPage() {
  await loadDashboardLocale();
  return (
    <ComingSoonIntegration
      icon={Music2}
      title={tr("تيك توك")}
      subtitle={tr("اكتشاف الطلبات من تعليقات ورسائل TikTok Shop")}
      name="TikTok Shop"
      description={tr("ربط حسابك التجاري على تيك توك لاكتشاف طلبات الشراء من التعليقات والرسائل تلقائياً.")}
      features={[
        tr("تحليل تعليقات الفيديوهات"),
        tr("اكتشاف الطلبات من TikTok DM"),
        tr("تكامل مع TikTok Shop"),
        tr("تتبع المنتجات الأكثر طلباً"),
      ]}
    />
  );
}
