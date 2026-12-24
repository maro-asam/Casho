"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Loader2, ShoppingBag } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { ProductCardData } from "../../types";
import { openCart } from "../../shared/cart-events";
import { useAddToCart } from "../../shared/use-add-to-cart";
import { supplyTotal } from "../lib/supply";
import { wqToast } from "../toast";
import { Band, Highlighted, Kicker, PlateImage, Wrap, btn, num } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** Home section `showSupplyList` (Casho Waraq only, optional): «جهّز طلبك» —
 *  a ruled checklist with one product from each category (lib/supply.ts),
 *  everything ticked to start. The shopper unticks what they don't need, sees
 *  the total, and adds the rest to the cart in one press. Products are added
 *  one after the other with the store's own cart action, so stock and prices
 *  are checked as usual; anything refused is reported and left ticked. */
export default function SupplyList({ items, storeSlug }: { items: ProductCardData[]; storeSlug: string }) {
  const [ticked, setTicked] = useState(() => new Set(items.map((p) => p.id)));
  const [busy, setBusy] = useState(false);
  const { add } = useAddToCart(storeSlug);
  const total = useMemo(() => supplyTotal(items, ticked), [items, ticked]);
  const count = ticked.size;

  const toggle = (id: string) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const addAll = async () => {
    if (count === 0 || busy) return;
    setBusy(true);
    const failed: string[] = [];
    let added = 0;
    for (const p of items) {
      if (!ticked.has(p.id)) continue;
      const res = await add(p.id, undefined, 1);
      if (res.ok) added += 1;
      else failed.push(p.name);
    }
    setBusy(false);
    if (added > 0) wqToast.success(st("اتضاف للسلة {0} منتج", num(added)), { action: { label: st("السلة"), onClick: openCart } });
    if (failed.length > 0) wqToast.error(st("معرفناش نضيف: {0}", failed.join("، ")));
    else openCart();
  };

  return (
    <Band tone="alt" className="wq-section wq-supply-band">
      <Wrap>
        <div className="wq-supply wq-reveal">
          <header className="wq-supply-head">
            <Kicker>{st("في خطوة واحدة")}</Kicker>
            <h2 className="wq-h2 text-balance">
              <Highlighted text={st("جهّز طلبك مرة واحدة")} />
            </h2>
            <p className="wq-note">{st("حاجة من كل قسم. شيل العلامة من اللي مش محتاجه، والباقي يتضاف للسلة بضغطة.")}</p>
          </header>

          <ul className="wq-supply-list">
            {items.map((p) => {
              const on = ticked.has(p.id);
              return (
                <li key={p.id}>
                  <label className="wq-supply-row" data-on={on}>
                    <input type="checkbox" checked={on} onChange={() => toggle(p.id)} className="sr-only" />
                    <span aria-hidden className="wq-check">
                      <Check />
                    </span>
                    <span className="wq-supply-thumb">
                      <PlateImage src={p.image} sizes="48px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="wq-supply-name">{p.name}</span>
                      {p.categoryName && <span className="wq-supply-cat">{p.categoryName}</span>}
                    </span>
                    <span className="wq-supply-price wq-num">{formatPrice(p.price)}</span>
                  </label>
                </li>
              );
            })}
          </ul>

          <footer className="wq-supply-foot">
            <p className="wq-supply-total">
              <span>{st("الإجمالي ({0} منتج)", num(count))}</span>
              <b className="wq-num">{formatPrice(total)}</b>
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={addAll} disabled={count === 0 || busy} className={btn({ size: "lg" })}>
                {busy ? <Loader2 aria-hidden className="animate-spin" /> : <ShoppingBag aria-hidden />}
                {st("ضيف المختار للسلة")}
              </button>
              <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ variant: "outline", size: "lg" })}>
                {st("كل المنتجات")}
              </Link>
            </div>
          </footer>
        </div>
      </Wrap>
    </Band>
  );
}
