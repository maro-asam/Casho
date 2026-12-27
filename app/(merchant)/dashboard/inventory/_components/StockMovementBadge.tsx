"use client";

import { Tag, type PillTone } from "@/components/saas-page";
import { StockMovementType } from "@prisma/client";
import { tr } from "@/lib/i18n/dashboard";

const config: Record<StockMovementType, { label: string; tone: PillTone }> = {
  SALE: { get label() { return tr("بيع"); }, tone: "info" },
  RETURN: { get label() { return tr("إرجاع"); }, tone: "neutral" },
  PURCHASE: { get label() { return tr("شراء"); }, tone: "success" },
  ADJUSTMENT: { get label() { return tr("تسوية"); }, tone: "info" },
  DAMAGE: { get label() { return tr("تلف"); }, tone: "danger" },
  INITIAL: { get label() { return tr("رصيد ابتدائي"); }, tone: "neutral" },
  TRANSFER_IN: { get label() { return tr("تحويل وارد"); }, tone: "success" },
  TRANSFER_OUT: { get label() { return tr("تحويل صادر"); }, tone: "info" },
  COUNT: { get label() { return tr("جرد"); }, tone: "neutral" },
  WRITE_OFF: { get label() { return tr("شطب"); }, tone: "danger" },
};

export function StockMovementBadge({ type }: { type: StockMovementType }) {
  const c = config[type] ?? { label: type, tone: "info" as const };
  return <Tag tone={c.tone}>{c.label}</Tag>;
}
