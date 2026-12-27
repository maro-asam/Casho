import type { ReactNode } from "react";
import Link from "next/link";

import { LargeTitle, appleButton } from "@/components/saas-page";

type DashboardSectionHeaderProps = {
  title: string;
  description: ReactNode;
  badge?: string | number;
  actionLabel?: string;
  actionHref?: string;
};

/** The kit's LargeTitle with a count beside the title and one optional action. */
export default function DashboardSectionHeader({ title, description, badge, actionLabel, actionHref }: DashboardSectionHeaderProps) {
  return (
    <LargeTitle
      title={
        badge === undefined ? (
          title
        ) : (
          <span className="inline-flex items-center gap-2.5">
            {title}
            <span className="rounded-full bg-(--fill-3) px-2.5 py-0.5 text-[13px] leading-[18px] font-semibold tracking-normal text-muted-foreground tabular-nums">
              {badge}
            </span>
          </span>
        )
      }
      subtitle={description}
      actions={
        actionLabel &&
        actionHref && (
          <Link href={actionHref} className={appleButton.filled}>
            {actionLabel}
          </Link>
        )
      }
    />
  );
}
