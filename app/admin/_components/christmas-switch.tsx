"use client";

import { useState, useTransition } from "react";
import { Snowflake } from "lucide-react";
import { toast } from "sonner";

import { SetChristmasAction } from "@/actions/admin/seasonal.actions";
import { Switch } from "@/components/ui/switch";
import { tr, trv } from "@/lib/i18n/dashboard";

/** The Casho-wide Christmas switch: snow on the landing hero and on every merchant's dashboard. */
export function ChristmasSwitch({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();

  const change = (next: boolean) => {
    setOn(next);
    start(async () => {
      try {
        const res = await SetChristmasAction({ christmas: next });
        if (!res.ok) throw new Error(res.error);
        setOn(res.christmas);
        toast.success(res.christmas ? tr("الكريسماس اشتغل في كاشو") : tr("الكريسماس اتقفل في كاشو كلها"));
      } catch (error) {
        setOn(!next);
        toast.error(error instanceof Error ? trv(error.message) : tr("حصلت مشكلة، جرّب تاني"));
      }
    });
  };

  return (
    <section aria-labelledby="christmas-title" className="apple-card flex items-center justify-between gap-6 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-[29px] shrink-0 place-items-center rounded-[7px] bg-(--sys-teal) text-white">
          <Snowflake className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 id="christmas-title" className="text-[15px] font-semibold">
            {tr("الكريسماس")}
          </h2>
          <p className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">
            {tr("تلج نازل في الصفحة الرئيسية، وتلج بيتكوّم على كارت الترحيب في لوحة كل تاجر. التاجر يقدر يقفله عنده بس.")}
          </p>
        </div>
      </div>
      <Switch aria-label={tr("الكريسماس")} checked={on} disabled={pending} onCheckedChange={change} />
    </section>
  );
}
