"use client";

import { BadgeCheck } from "lucide-react";

import { rideName } from "@/lib/products/fitment";
import { cn } from "@/lib/utils";
import { openFinder } from "../lib/events";
import { useRide } from "./use-ride";
import { st } from "@/lib/i18n/storefront";

/** The saved model in the header. Shows once there is one, so a store whose
 *  products fit nothing in particular never sees it. */
export default function RideChip({ storeSlug, className, compact }: { storeSlug: string; className?: string; compact?: boolean }) {
  const { ride } = useRide(storeSlug);
  if (!ride) return null;
  return (
    <button type="button" onClick={openFinder} aria-haspopup="dialog" aria-label={st("الموديل بتاعك: {0}. غيّره", rideName(ride))} className={cn("ws-ride ws-fitui", className)} data-compact={compact || undefined}>
      <BadgeCheck aria-hidden />
      <span>{compact ? ride.model || ride.make : rideName(ride)}</span>
    </button>
  );
}
