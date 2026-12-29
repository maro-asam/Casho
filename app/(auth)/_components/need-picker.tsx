"use client";

import { Check, Eye, Globe, type LucideIcon, Megaphone, Rocket, Store } from "lucide-react";

import { radioKeys, radioTabIndex } from "@/components/saas-page/radio-keys";
import { CURRENT_PLATFORMS, CURRENT_PLATFORM_LABELS, SIGNUP_NEEDS, SIGNUP_NEED_COPY, type CurrentPlatform, type SignupNeed } from "@/lib/onboarding/signup-need";
import { cn } from "@/lib/utils";

const ICONS: Record<SignupNeed, { icon: LucideIcon; tone: string }> = {
  BRAND_NO_WEBSITE: { icon: Megaphone, tone: "bg-(--sys-indigo)" },
  STARTING: { icon: Rocket, tone: "bg-(--sys-green)" },
  MIGRATING: { icon: Globe, tone: "bg-primary" },
  PHYSICAL_SHOP: { icon: Store, tone: "bg-(--sys-orange)" },
  EXPLORING: { icon: Eye, tone: "bg-(--sys-gray)" },
};

/**
 * "إنت فين دلوقتي؟" — one choice, shared by the email and Google signups.
 * The form submits it as hidden `signupNeed` / `currentPlatform` fields.
 */
export function NeedPicker({
  need,
  platform,
  onNeed,
  onPlatform,
  errors,
}: {
  need: SignupNeed | null;
  platform: CurrentPlatform | null;
  onNeed: (need: SignupNeed) => void;
  onPlatform: (platform: CurrentPlatform) => void;
  errors?: { signupNeed?: string; currentPlatform?: string };
}) {
  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="إنت فين دلوقتي؟" aria-required onKeyDown={radioKeys} className="space-y-2.5">
        {SIGNUP_NEEDS.map((key, i) => {
          const { icon: Icon, tone } = ICONS[key];
          const { title, line } = SIGNUP_NEED_COPY[key];
          const active = need === key;
          return (
            <div
              key={key}
              className={cn(
                "rounded-[14px] bg-card transition-shadow duration-200 ease-(--ease-apple)",
                active ? "ring-2 ring-primary" : "ring-1 ring-transparent hover:ring-foreground/10 has-[>button:focus-visible]:ring-2 has-[>button:focus-visible]:ring-ring",
              )}
            >
              <button
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={radioTabIndex(active, need !== null, i)}
                onClick={() => onNeed(key)}
                className="apple-press flex min-h-16 w-full items-center gap-3 rounded-[14px] p-3.5 text-start focus-visible:outline-none"
              >
                <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-[11px] text-white", tone)}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] leading-6 font-semibold">{title}</span>
                  <span className="block text-[13px] leading-5 text-muted-foreground">{line}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full transition-colors",
                    active ? "bg-primary text-primary-foreground" : "ring-[1.5px] ring-(--label-3) ring-inset",
                  )}
                >
                  {active && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>

              {key === "MIGRATING" && active && (
                <div className="px-3.5 pb-3.5 motion-safe:animate-in motion-safe:fade-in">
                  <p className="mb-2 text-[13px] font-semibold text-muted-foreground">متجرك الحالي على إيه؟</p>
                  <div role="radiogroup" aria-label="متجرك الحالي على إيه؟" aria-required onKeyDown={radioKeys} className="grid grid-cols-2 gap-2">
                    {CURRENT_PLATFORMS.map((p, j) => {
                      const on = platform === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          tabIndex={radioTabIndex(on, platform !== null, j)}
                          onClick={() => onPlatform(p)}
                          className={cn(
                            "apple-press min-h-11 rounded-[12px] px-3 py-2 text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            on ? "bg-primary font-semibold text-primary-foreground" : "bg-(--fill-3) text-foreground/80 hover:text-foreground",
                          )}
                        >
                          {CURRENT_PLATFORM_LABELS[p]}
                        </button>
                      );
                    })}
                  </div>
                  {errors?.currentPlatform && !platform && (
                    <p role="alert" className="pt-2 text-[13px] text-[#d70015] dark:text-(--sys-red)">
                      {errors.currentPlatform}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {errors?.signupNeed && !need && (
        <p role="alert" className="px-1 text-[13px] text-[#d70015] dark:text-(--sys-red)">
          {errors.signupNeed}
        </p>
      )}
    </div>
  );
}
