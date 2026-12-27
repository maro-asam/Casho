"use client";

import { Check } from "lucide-react";

import { fitsRide, type Fit } from "@/lib/products/fitment";
import { useRide } from "./use-ride";
import { st } from "@/lib/i18n/storefront";

/** «يناسبك» on a card whose product lists the shopper's saved model. */
export default function FitBadge({ storeSlug, fits, universal }: { storeSlug: string; fits: Fit[]; universal: boolean }) {
  const { ride } = useRide(storeSlug);
  if (!ride || (!universal && fits.length === 0) || !fitsRide({ fits, universal }, ride)) return null;
  return (
    <span className="ws-fitbadge ws-fitui">
      <Check aria-hidden strokeWidth={3} />
      {st("يناسبك")}
    </span>
  );
}
