import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";

import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { ComingSoonIntegration } from "../_components/ComingSoonIntegration";

export const metadata: Metadata = { title: "Facebook Messenger" };

export default async function FacebookIntegrationPage() {
  await loadDashboardLocale();
  return (
    <ComingSoonIntegration
      icon={MessageSquare}
      title="Facebook Messenger"
      subtitle={tr("اكتشاف الطلبات من رسائل Facebook Messenger تلقائياً")}
      name="Facebook Messenger"
      description={tr("ربط صفحتك التجارية على Facebook لاستقبال وتحليل طلبات الرسائل تلقائياً بالذكاء الاصطناعي.")}
      features={[
        tr("تحليل محادثات Messenger تلقائياً"),
        tr("اكتشاف الطلبات من الرسائل النصية"),
        tr("دعم الرد الآلي على الاستفسارات"),
        tr("تكامل مع صفحات Facebook Business"),
      ]}
    />
  );
}
