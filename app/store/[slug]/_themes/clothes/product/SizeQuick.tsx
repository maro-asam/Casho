"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { openCart } from "../../shared/cart-events";
import { useAddToCart } from "../../shared/use-add-to-cart";
import { sizeQuickFits } from "../lib/clothes";
import { clToast } from "../toast";
import { st } from "@/lib/i18n/storefront";

type Product = { id: string; name: string; stock: number; sizes: string[]; colors: string[] };

/** The sizes on the card, to add in one tap: a strip that rises over the
 *  bottom of the photo when the card is pointed at (always shown on touch
 *  screens, under the photo). Only for a piece whose one choice is the size —
 *  with several colors the card's quick view asks first. A single color rides
 *  along with the size, as the product page would send it. */
export default function SizeQuick({ storeSlug, product, className }: { storeSlug: string; product: Product; className?: string }) {
  const { add, pending } = useAddToCart(storeSlug);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!sizeQuickFits(product)) return null;

  const pick = async (e: React.MouseEvent, size: string) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(size);
    const features: Record<string, string> = { size };
    if (product.colors.length === 1) features.color = product.colors[0];
    const res = await add(product.id, features, 1);
    setBusy(null);
    if (!res.ok) return clToast.error(res.message);
    setDone(size);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(null), 1600);
    clToast.success(st("اتضافت للحقيبة: {0} · {1}", product.name, size), { action: { label: st("الحقيبة"), onClick: openCart } });
  };

  return (
    <div className={cn("cl-sizequick", className)} role="group" aria-label={st("أضف {0} بمقاس", product.name)}>
      <span className="cl-sizequick-label">{st("أضف بمقاسك")}</span>
      <ul>
        {product.sizes.slice(0, 7).map((size) => (
          <li key={size}>
            <button type="button" disabled={pending} onClick={(e) => pick(e, size)} aria-label={st("أضف مقاس {0} للحقيبة", size)} data-done={done === size || undefined}>
              {busy === size ? <Loader2 aria-hidden className="animate-spin" /> : done === size ? <Check aria-hidden /> : <span dir="ltr">{size}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
