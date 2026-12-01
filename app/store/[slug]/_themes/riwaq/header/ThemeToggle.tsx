"use client";

import { cn } from "@/lib/utils";
import { AppearanceToggle } from "../../shared/appearance-controls";

/** One-tap light/dark switch for shoppers (hidden when the merchant turned it off). */
export default function ThemeToggle({ className }: { className?: string }) {
  return (
    <AppearanceToggle
      className={cn("grid size-11 place-items-center transition-colors hover:text-(--rq-accent) [&_svg]:size-[1.125rem]", className)}
    />
  );
}
