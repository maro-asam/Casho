"use client";

import { Heart } from "lucide-react";

import { cn } from "@/lib/utils";
import { useLocalList } from "../../shared/local-list";
import { openWishlist, wishKey } from "../lib/events";
import { hdToast } from "../toast";
import { st } from "@/lib/i18n/storefront";

/** Saves a piece to the shopper's wishlist (kept in this browser). */
export default function WishButton({ storeSlug, productId, name, className, label }: { storeSlug: string; productId: string; name: string; className?: string; /** Show text next to the heart. */ label?: boolean }) {
  const { list, toggle } = useLocalList(wishKey(storeSlug), 60);
  const on = list.includes(productId);

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? st("شيل {0} من المفضلة", name) : st("احفظ {0} في المفضلة", name)}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId);
        if (!on) hdToast.success(st("اتحفظت في المفضلة"), { action: { label: st("المفضلة"), onClick: openWishlist } });
      }}
      className={cn("hd-wish", label && "hd-wish--label", className)}
      data-on={on}
    >
      <Heart aria-hidden />
      {label && <span>{on ? st("في المفضلة") : st("احفظها في المفضلة")}</span>}
    </button>
  );
}
