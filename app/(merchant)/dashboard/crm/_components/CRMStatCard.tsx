import type { LucideIcon } from "lucide-react";

import { Metric, type PillTone } from "@/components/saas-page";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; label?: string };
  color?: "default" | "green" | "amber" | "red" | "blue" | "purple";
}

const TONE: Record<NonNullable<Props["color"]>, PillTone> = {
  default: "info",
  green: "success",
  amber: "warning",
  red: "danger",
  blue: "info",
  purple: "accent",
};

export function CRMStatCard({ title, value, subtitle, icon, trend, color = "default" }: Props) {
  return (
    <Metric
      title={title}
      value={value}
      icon={icon}
      tone={TONE[color]}
      note={
        (subtitle || trend) && (
          <>
            {subtitle}
            {trend && (
              <span className="block">
                <span
                  dir="ltr"
                  className={cn("font-medium", trend.value > 0 ? "text-(--sys-green)" : trend.value < 0 ? "text-(--sys-red)" : undefined)}
                >
                  {trend.value > 0 ? "+" : ""}
                  {trend.value}%
                </span>{" "}
                {trend.label}
              </span>
            )}
          </>
        )
      }
    />
  );
}
