import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n/dashboard";

export function UsageBar({
  label,
  used,
  limit,
  isUnlimited,
  unit,
}: {
  label: string;
  used: number;
  limit: number | null;
  isUnlimited: boolean;
  unit?: string;
}) {
  if (isUnlimited || limit === null) {
    return (
      <div className="flex items-center justify-between gap-3 py-2">
        <span className="text-[15px] font-medium">{label}</span>
        <Badge variant="secondary">{tr("غير محدود")}</Badge>
      </div>
    );
  }

  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const reached = used >= limit;
  const warning = !reached && percent >= 90;

  return (
    <div className="flex flex-col gap-1.5 py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[15px] font-medium">{label}</span>
        <span className={cn("text-[15px] text-muted-foreground", reached && "font-medium text-destructive")}>
          {used} / {limit} {unit}
        </span>
      </div>
      <Progress
        value={percent}
        className={cn(reached && "[&>div]:bg-destructive", warning && !reached && "[&>div]:bg-(--sys-orange)")}
      />
      {reached ? (
        <p className="text-[13px] text-destructive">
          {tr("وصلت للحد الأقصى.")}{" "}
          <Link href="/change-plan" className="underline underline-offset-2">
            {tr("قم بالترقية")}
          </Link>{" "}{tr("لإضافة المزيد.")}
        </p>
      ) : warning ? (
        <p className="text-[13px] text-(--sys-orange)">{tr("أنت تستخدم {0}% من الحد المتاح.", percent)}</p>
      ) : null}
    </div>
  );
}
