import { Tag, type PillTone } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";

type HealthCategory = "HEALTHY" | "ACTIVE" | "AT_RISK" | "LOST";

const config: Record<HealthCategory, { label: string; tone: PillTone }> = {
  HEALTHY: { get label() { return tr("صحي"); }, tone: "success" },
  ACTIVE: { get label() { return tr("نشط"); }, tone: "info" },
  AT_RISK: { get label() { return tr("في خطر"); }, tone: "warning" },
  LOST: { get label() { return tr("خامل"); }, tone: "danger" },
};

export function CustomerHealthBadge({
  category,
  score,
}: {
  category: HealthCategory;
  score: number;
}) {
  const { label, tone } = config[category];
  return (
    <Tag tone={tone}>
      <span className="font-semibold tabular-nums">{score}</span>
      {label}
    </Tag>
  );
}

export function CustomerStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: PillTone }> = {
    ACTIVE: { label: tr("نشط"), tone: "success" },
    VIP: { label: "VIP", tone: "warning" },
    INACTIVE: { label: tr("غير نشط"), tone: "neutral" },
    BLOCKED: { label: tr("محظور"), tone: "danger" },
  };
  const { label, tone } = map[status] ?? map.ACTIVE;
  return (
    <Tag tone={tone}>{label}</Tag>
  );
}
