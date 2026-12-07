"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { SetReviewStatusAction } from "@/actions/products/reviews.actions";
import { appleButton } from "@/components/saas-page";
import type { ReviewDecision } from "@/lib/reviews/rules";
import { cn } from "@/lib/utils";
import { tr, trv } from "@/lib/i18n/dashboard";

/** Publish / hide a review, then refresh the list (tab counts, sidebar badge and summary follow). */
export function useReviewDecision(reviewId: string) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function decide(decision: ReviewDecision) {
    start(async () => {
      const result = await SetReviewStatusAction(reviewId, decision);
      if (!result.ok) {
        toast.error(trv(result.message));
        return;
      }
      toast.success(decision === "approve" ? tr("اتنشرت المراجعة في المتجر") : tr("المراجعة مش هتظهر في المتجر"));
      router.refresh();
    });
  }

  return { pending, decide };
}

/** Approve / reject right on a waiting review's card. */
export function ModerateButtons({ reviewId, className }: { reviewId: string; className?: string }) {
  const { pending, decide } = useReviewDecision(reviewId);
  return (
    <div className={cn("relative z-10 flex items-center gap-2", className)}>
      <button type="button" onClick={() => decide("approve")} disabled={pending} className={cn(appleButton.filled, "h-9 px-4 text-[14px]")}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        {tr("موافقة ونشر")}
      </button>
      <button type="button" onClick={() => decide("reject")} disabled={pending} className={cn(appleButton.tinted, "bg-card text-[14px]")}>
        <X className="size-4" />
        {tr("رفض")}
      </button>
    </div>
  );
}
