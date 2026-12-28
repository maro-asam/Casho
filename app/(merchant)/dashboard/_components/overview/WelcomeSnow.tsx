"use client";

import { Snowflake } from "lucide-react";
import Snowfall from "@/components/seasonal/snowfall";
import { useDashboardSnow } from "@/lib/seasonal/snow-pref";
import { tr } from "@/lib/i18n/dashboard";
import { cn } from "@/lib/utils";

/** Snow falling onto the greeting card and settling on its top edge (the canvas overlaps the card's 22px corners). Not on phones. */
export function WelcomeSnowPile() {
  const [on] = useDashboardSnow();
  if (!on) return null;
  return (
    <Snowfall
      mode="pile"
      density={2600}
      maxFlakes={36}
      maxPile={10}
      cornerRadius={22}
      // Desktop only, and close to the card: on phones (and spread over the
      // page title) the separate flakes read as specks on the screen.
      className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-22px)] z-10 hidden h-[70px] w-full sm:block text-slate-400/80 [--snow-shadow:rgba(15,23,42,0.16)] dark:text-white/90 dark:[--snow-shadow:rgba(0,0,0,0.55)]"
    />
  );
}

/** The merchant's own on / off switch for the snow (remembered in this browser). */
export function WelcomeSnowToggle() {
  const [on, setOn] = useDashboardSnow();
  const label = on ? tr("وقّف التلج") : tr("شغّل التلج");
  return (
    <button
      type="button"
      onClick={() => setOn(!on)}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={cn(
        "apple-press hidden size-7 shrink-0 place-items-center self-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid",
        on ? "bg-primary/10 text-primary hover:bg-primary/15" : "bg-(--fill-3) text-muted-foreground hover:bg-muted",
      )}
    >
      <Snowflake className="size-3.5" />
    </button>
  );
}
