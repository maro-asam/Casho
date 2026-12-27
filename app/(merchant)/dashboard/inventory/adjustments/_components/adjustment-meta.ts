import type { AdjustmentReason } from "@prisma/client";

import type { PillTone } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";

export const REASON_LABELS: Record<AdjustmentReason, string> = {
  get DAMAGE() { return tr("تلف"); },
  get THEFT() { return tr("سرقة"); },
  get EXPIRY() { return tr("انتهاء صلاحية"); },
  get COUNT_CORRECTION() { return tr("تصحيح جرد"); },
  get LOSS() { return tr("ضياع"); },
  get FOUND() { return tr("عثر عليه"); },
  get OTHER() { return tr("أخرى"); },
};

export const REASON_TONES: Record<AdjustmentReason, PillTone> = {
  DAMAGE: "danger",
  THEFT: "danger",
  EXPIRY: "danger",
  COUNT_CORRECTION: "neutral",
  LOSS: "danger",
  FOUND: "neutral",
  OTHER: "neutral",
};
