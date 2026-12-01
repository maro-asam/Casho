"use client";

import { cn } from "@/lib/utils";
import { AppearanceSegments as Segments, AppearanceToggle as Toggle } from "../../shared/appearance-controls";

/** One tap between light and dark (hidden when the merchant turned the switch off). */
export function AppearanceToggle({ className }: { className?: string }) {
  return <Toggle className={cn("mk-icon", className)} />;
}

/** Segmented control: automatic, light or dark. */
export function AppearanceSegments({ className }: { className?: string }) {
  return <Segments className={cn("mk-segments", className)} itemClassName="mk-segment" />;
}
