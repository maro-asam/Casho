import type { LucideIcon } from "lucide-react";

import { BackLink, LargeTitle, Tag, Unavailable } from "@/components/saas-page";
import { tdir, tr } from "@/lib/i18n/dashboard";

/** A channel that isn't open yet: what it will do, in the kit's empty state. */
export function ComingSoonIntegration({
  icon,
  title,
  subtitle,
  name,
  description,
  features,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  name: string;
  description: string;
  features: string[];
}) {
  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        eyebrow={<BackLink href="/integrations">{tr("التكاملات")}</BackLink>}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {title}
            <Tag tone="neutral">{tr("قريباً")}</Tag>
          </span>
        }
        subtitle={subtitle}
      />
      <section className="apple-card">
        <Unavailable
          icon={icon}
          title={name}
          description={description}
          action={
            <ul className="space-y-1.5 text-start text-[15px] text-muted-foreground">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-(--label-3)" />
                  {f}
                </li>
              ))}
            </ul>
          }
        />
      </section>
    </div>
  );
}
