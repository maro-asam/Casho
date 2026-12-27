import type { Metadata } from "next";
import { Phone } from "lucide-react";

import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { ComingSoonIntegration } from "../_components/ComingSoonIntegration";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("واتساب") };
}

export default async function WhatsappIntegrationPage() {
  await loadDashboardLocale();
  return (
    <ComingSoonIntegration
      icon={Phone}
      title={tr("واتساب")}
      subtitle={tr("اكتشاف الطلبات من محادثات واتساب البزنس تلقائياً")}
      name={tr("واتساب بزنس")}
      description={tr("ربط حسابك التجاري على واتساب لاستقبال وتحليل طلبات الرسائل تلقائياً بالذكاء الاصطناعي.")}
      features={[
        tr("تحليل محادثات واتساب البزنس"),
        tr("اكتشاف الطلبات النصية والصوتية"),
        tr("دعم القوائم والأزرار التفاعلية"),
        tr("تكامل مع WhatsApp Business API"),
      ]}
    />
  );
}
