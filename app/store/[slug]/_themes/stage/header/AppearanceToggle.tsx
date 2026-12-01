"use client";

import { cn } from "@/lib/utils";
import { AppearanceSegments as Segments, AppearanceToggle as Toggle } from "../../shared/appearance-controls";

/** One tap between light and dark (hidden when the merchant turned the switch off). */
export function AppearanceToggle({ className }: { className?: string }) {
  return <Toggle className={cn("sg-icon", className)} />;
}

/** Segmented control: automatic, light or dark. */
export function AppearanceSegments({ className }: { className?: string }) {
  return <Segments className={cn("sg-segments", className)} itemClassName="sg-segment" />;
}
