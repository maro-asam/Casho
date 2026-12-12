import type { TransferStatus } from "@prisma/client";
import type { PillTone } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";

/** One status vocabulary for the list, the detail page and the filters. */
export const TRANSFER_STATUS_META: Record<TransferStatus, { readonly label: string; tone: PillTone }> = {
  PENDING: { get label() { return tr("مستني الموافقة"); }, tone: "warning" },
  // Legacy: an approval that hadn't shipped yet. It waits for the owner like a new request.
  APPROVED: { get label() { return tr("مستني الموافقة"); }, tone: "warning" },
  SHIPPED: { get label() { return tr("في الطريق"); }, tone: "info" },
  RECEIVED: { get label() { return tr("اتسلّم"); }, tone: "success" },
  REJECTED: { get label() { return tr("اترفض"); }, tone: "danger" },
  CANCELLED: { get label() { return tr("اتلغى"); }, tone: "neutral" },
};

/** The short number people say out loud: the last 6 characters, like orders. */
export const transferRef = (id: string) => `#${id.slice(-6).toUpperCase()}`;

export const personName = (p: { name: string | null; email: string } | null | undefined) =>
  p ? p.name?.trim() || p.email : tr("حد من الفريق");
