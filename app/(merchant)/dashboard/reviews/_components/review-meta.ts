import type { ProductReviewStatus } from "@prisma/client";

import type { PillTone } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";

/** Review statuses: the `?status=` tab value, the DB value, the label and its tone — one list for tabs, tags and menus. */
export const REVIEW_STATUSES = [
  { value: "pending", status: "PENDING", tone: "warning", get label() { return tr("مستنية موافقتك"); } },
  { value: "approved", status: "APPROVED", tone: "success", get label() { return tr("منشورة"); } },
  { value: "rejected", status: "REJECTED", tone: "neutral", get label() { return tr("مرفوضة"); } },
] as const satisfies readonly { value: string; status: ProductReviewStatus; tone: PillTone; label: string }[];

export type ReviewStatusParam = (typeof REVIEW_STATUSES)[number]["value"];

export function readReviewStatus(value: string | undefined) {
  return REVIEW_STATUSES.find((s) => s.value === value);
}

export function reviewStatusMeta(status: ProductReviewStatus) {
  return REVIEW_STATUSES.find((s) => s.status === status)!;
}
