"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import { useOptionalStoreTheme } from "../../../_context/StoreThemeContext";
import { openCart } from "../../shared/cart-events";
import { useAddToCart } from "../../shared/use-add-to-cart";
import { openQuickView } from "../lib/events";
import { msToast } from "../toast";
import { st } from "@/lib/i18n/storefront";

type Product = { id: string; name: string; slug: string; stock: number; hasOptions: boolean };

/** The card's one action. A plain item goes straight into the bag; one with
 *  options — or a service that asks for the brief — opens its quick view first. */
export default function QuickAdd({ storeSlug, product, service, className }: { storeSlug: string; product: Product; /** Made to order: the store asks for the brand name and the idea. */ service?: boolean; className?: string }) {
  const { add, pending } = useAddToCart(storeSlug);
  const briefOn = useOptionalStoreTheme()?.layout.brief !== false;
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (product.stock <= 0) return null;
  const briefed = Boolean(service && briefOn);
  const choose = product.hasOptions || briefed;

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (choose) return openQuickView(product.slug);
    const res = await add(product.id, undefined, 1);
    if (!res.ok) return msToast.error(res.message);
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1600);
    msToast.success(st("اتضاف للسلة: {0}", product.name), { action: { label: st("السلة"), onClick: openCart } });
  };

  const label = choose ? (briefed ? st("اطلب الخدمة") : st("اختار")) : st("أضف للسلة");
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-label={choose ? st("اختار تفاصيل {0}", product.name) : st("أضف {0} للسلة", product.name)}
      className={cn("ms-quick", className)}
      data-done={done}
    >
      {pending ? <Loader2 aria-hidden className="animate-spin" /> : done ? <Check aria-hidden /> : <Plus aria-hidden />}
      <span className="ms-quick-label">{done ? st("اتضاف") : label}</span>
    </button>
  );
}
