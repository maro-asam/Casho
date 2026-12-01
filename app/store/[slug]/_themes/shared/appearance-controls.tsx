"use client";

// The light / dark controls every theme draws in its own skin (class names in,
// theme CSS styles them). Both render nothing when the merchant turned the
// shopper switch off in the Studio.

import { Moon, Sun } from "lucide-react";

import { st } from "@/lib/i18n/storefront";
import { useAppearance, type Appearance } from "./appearance";

/** One tap between light and dark. */
export function AppearanceToggle({ className }: { className?: string }) {
  const { enabled, dark, set, ready } = useAppearance();
  if (!enabled) return null;
  // Until hydration ends the server's guess (light) stands, so the markup matches.
  const isDark = ready && dark;
  return (
    <button
      type="button"
      onClick={() => set(dark ? "light" : "dark")}
      aria-label={isDark ? st("الوضع الفاتح") : st("الوضع الغامق")}
      className={className}
    >
      {isDark ? <Sun /> : <Moon />}
    </button>
  );
}

const OPTIONS: { value: Appearance; label: string }[] = [
  { value: "system", get label() { return st("تلقائي"); } },
  { value: "light", get label() { return st("فاتح"); } },
  { value: "dark", get label() { return st("غامق"); } },
];

/** Segmented control: automatic, light or dark. */
export function AppearanceSegments({ className, itemClassName }: { className?: string; itemClassName?: string }) {
  const { enabled, appearance, set, ready } = useAppearance();
  if (!enabled) return null;
  return (
    <div role="radiogroup" aria-label={st("مظهر المتجر")} className={className}>
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={ready && appearance === o.value}
          onClick={() => set(o.value)}
          className={itemClassName}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
