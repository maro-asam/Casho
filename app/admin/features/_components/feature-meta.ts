import type { FeatureType } from "@prisma/client";
import { tr } from "@/lib/i18n/dashboard";

export const FEATURE_TYPE_LABELS: Record<FeatureType, string> = {
  get BOOLEAN() { return tr("تشغيل / إيقاف"); },
  get NUMERIC_LIMIT() { return tr("حد رقمي"); },
  get PERCENTAGE() { return tr("نسبة"); },
  get TEXT() { return tr("نص"); },
  get ENUM() { return tr("اختيار من قائمة"); },
};
