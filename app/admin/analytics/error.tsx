"use client";

import { AlertTriangle } from "lucide-react";
import { Unavailable, appleButton } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";

export default function AnalyticsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="apple-card">
      <Unavailable
        icon={AlertTriangle}
        title={tr("مقدرناش نحمّل التحليلات")}
        description={tr("غالبًا قاعدة البيانات اتأخرت في الرد. الأرقام مش هتظهر غلط — جرّب تاني بعد لحظة.")}
        action={
          <button type="button" onClick={reset} className={appleButton.filled}>
            {tr("جرّب تاني")}
          </button>
        }
      />
    </div>
  );
}
