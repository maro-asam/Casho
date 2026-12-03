"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, ShoppingBag, SlidersHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";
import { openCart } from "../../shared/cart-events";
import { useAddToCart } from "../../shared/use-add-to-cart";
import { openQuickView } from "../lib/events";
import { mwToast } from "../toast";
import { st } from "@/lib/i18n/storefront";

type Product = { id: string; name: string; slug: string; stock: number; hasOptions: boolean };

/** The card's one action, always in sight. A plain piece goes straight into
 *  the cart; one with sizes or colors opens its quick view so the shopper
 *  picks first. Sold out, it says so and does nothing. The card's style
 *  decides where it sits (across the card, or round on the photo). */
export default function QuickAdd({ storeSlug, product, className }: { storeSlug: string; product: Product; className?: string }) {
  const { add, pending } = useAddToCart(storeSlug);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (product.stock <= 0)
    return (
      <span className={cn("mw-quick", className)} data-out="true" aria-hidden>
        <span className="mw-quick-label">{st("نفدت الكمية")}</span>
      </span>
    );

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.hasOptions) return openQuickView(product.slug);
    const res = await add(product.id, undefined, 1);
    if (!res.ok) return mwToast.error(res.message);
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1600);
    mwToast.success(st("اتضافت للسلة: {0}", product.name), { action: { label: st("السلة"), onClick: openCart } });
  };

  const label = product.hasOptions ? st("اختار") : st("أضف للسلة");
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-label={product.hasOptions ? st("اختار الاختيارات لـ {0}", product.name) : st("أضف {0} للسلة", product.name)}
      className={cn("mw-quick", className)}
      data-done={done}
    >
      {pending ? <Loader2 aria-hidden className="animate-spin" /> : done ? <Check aria-hidden /> : product.hasOptions ? <SlidersHorizontal aria-hidden /> : <ShoppingBag aria-hidden />}
      <span className="mw-quick-label">{done ? st("اتضافت") : label}</span>
    </button>
  );
}
