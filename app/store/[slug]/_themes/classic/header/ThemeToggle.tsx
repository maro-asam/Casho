"use client";

import { btn } from "../ui";
import { AppearanceToggle } from "../../shared/appearance-controls";

/** One-tap light/dark switch for shoppers (hidden when the merchant turned it off). */
export default function ThemeToggle({ className }: { className?: string }) {
  return <AppearanceToggle className={btn({ variant: "ghost", size: "icon", className })} />;
}
