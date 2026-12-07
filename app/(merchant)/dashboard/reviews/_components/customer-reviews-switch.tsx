"use client";

import { useState, useTransition } from "react";
import { MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";

import { SetCustomerReviewsAction } from "@/actions/products/reviews.actions";
import { Switch } from "@/components/ui/switch";
import { tr, trv } from "@/lib/i18n/dashboard";

/** "Let customers write reviews": a button on every product page; each review waits here for the merchant's OK. */
export function CustomerReviewsSwitch({ enabled: initial }: { enabled: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [pending, start] = useTransition();

  function toggle(next: boolean) {
    setEnabled(next);
    start(async () => {
      const result = await SetCustomerReviewsAction(next);
      if (!result.ok) {
        setEnabled(!next);
        toast.error(trv(result.message));
        return;
      }
      toast.success(trv(result.message));
    });
  }

  return (
    <label className="apple-card flex cursor-pointer items-center gap-4 p-4 sm:px-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-(--sys-orange)/14 text-(--sys-orange)">
        <MessageSquarePlus className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{tr("خلّي العملاء يكتبوا تقييمات")}</span>
        <span className="mt-0.5 block text-[13px] leading-5 text-muted-foreground">
          {enabled
            ? tr("زرار \"اكتب تقييم\" ظاهر في صفحة كل منتج. كل تقييم بيوصلك هنا الأول، ومش بيظهر في المتجر غير لما توافق عليه.")
            : tr("هيظهر زرار \"اكتب تقييم\" في صفحة كل منتج، وكل تقييم بيوصلك هنا الأول — مش بيظهر في المتجر غير لما توافق عليه.")}
        </span>
      </span>
      <Switch
        checked={enabled}
        onCheckedChange={toggle}
        disabled={pending}
        aria-label={tr("خلّي العملاء يكتبوا تقييمات")}
        className="apple-switch shrink-0"
      />
    </label>
  );
}
