"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Minus, Plus } from "lucide-react";

import type { ProductAttribute } from "@/lib/products/attributes";
import { useOptionalStoreTheme } from "../../../_context/StoreThemeContext";
import type { WholesaleTier } from "../../types";
import { openCart } from "../../shared/cart-events";
import { swatchColor } from "../../shared/colors";
import { tierFor } from "../../shared/commerce";
import { storeHref } from "../../shared/store-path";
import { useAddToCart } from "../../shared/use-add-to-cart";
import { BRAND_NAME_KEY, BRIEF_KEY, MAX_BRIEF } from "@/lib/orders/account-fields";
import { readService } from "../lib/service";
import { msToast } from "../toast";
import { PlateImage, btn, num, optionLabel } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

export type BuyProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  sizes: string[];
  colors: string[];
  image: string | null;
  categoryName?: string | null;
  attributes: ProductAttribute[];
  description?: string | null;
  wholesaleOptions?: WholesaleTier[] | null;
};

type OptionKey = "size" | "color";

const MAX_BRAND = 80;

/** One of the product's own options: colors as swatches, everything else
 *  (packages, sizes) as boxes. */
function OptionGroup({
  id,
  kind,
  values,
  selected,
  onSelect,
  error,
}: {
  id: string;
  kind: "size" | "color";
  values: string[];
  selected: string | null;
  onSelect: (v: string) => void;
  error: boolean;
}) {
  const label = optionLabel(kind, values);
  const swatches = kind === "color" && values.every((v) => swatchColor(v));
  return (
    <fieldset id={id} className="ms-opt-group scroll-mt-40">
      <legend className="ms-opt-legend">
        {label}
        {selected && <span className="ms-opt-chosen"> — {selected}</span>}
      </legend>
      <div role="radiogroup" aria-label={label} className={swatches ? "ms-swatch-row" : "ms-optgrid"}>
        {values.map((v) => {
          const on = selected === v;
          if (swatches)
            return (
              <button key={v} type="button" role="radio" aria-checked={on} aria-label={v} title={v} onClick={() => onSelect(v)} className="ms-swatch-btn" data-error={error || undefined}>
                <span className="ms-swatch" style={{ background: swatchColor(v)! }} />
              </button>
            );
          return (
            <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onSelect(v)} className="ms-optbox" data-error={error || undefined}>
              {v}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-(--ms-error)">
          {st("اختار {0} الأول.", label)}
        </p>
      )}
    </fieldset>
  );
}

/** What goes on the design: the brand name and the idea in a few words.
 *  Optional — the store follows up on WhatsApp — and sent with the order as
 *  the line's `brandName` / `brief`. */
function BriefGroup({ id, brand, brief, onBrand, onBrief }: { id: string; brand: string; brief: string; onBrand: (v: string) => void; onBrief: (v: string) => void }) {
  return (
    <fieldset id={id} className="ms-opt-group ms-brief scroll-mt-40">
      <legend className="ms-opt-legend">
        {st("البريف")}
        <span className="ms-opt-chosen"> — {st("اختياري")}</span>
      </legend>
      <label className="ms-bf">
        <span className="ms-bf-label">{st("اسم البراند أو النشاط")}</span>
        <input value={brand} onChange={(e) => onBrand(e.target.value)} maxLength={MAX_BRAND} autoComplete="organization" placeholder={st("مثلًا: نخلة كافيه")} className="ms-input" />
      </label>
      <label className="ms-bf">
        <span className="ms-bf-label">
          {st("فكرتك باختصار")}
          <span className="ms-num ms-bf-count" aria-hidden>
            {num(brief.length)}/{num(MAX_BRIEF)}
          </span>
        </span>
        <textarea value={brief} onChange={(e) => onBrief(e.target.value)} maxLength={MAX_BRIEF} rows={3} placeholder={st("الألوان اللي بتحبها، الإحساس اللي عايزه، أمثلة عاجباك…")} className="ms-input ms-textarea" />
      </label>
      <p className="text-xs leading-5 text-(--ms-ink-2)">{st("بعد الطلب بنكلمك واتساب نكمّل باقي التفاصيل.")}</p>
    </fieldset>
  );
}

export function Qty({ value, max, onChange, disabled }: { value: number; max: number; onChange: (n: number) => void; disabled?: boolean }) {
  return (
    <div className="ms-qty">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={disabled || value <= 1} aria-label={st("تقليل الكمية")}>
        <Minus />
      </button>
      <output aria-live="polite" aria-label={st("الكمية")} className="ms-num">
        {num(value)}
      </output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max} aria-label={st("زيادة الكمية")}>
        <Plus />
      </button>
    </div>
  );
}

/** Options, the brief (for services), quantity pricing, quantity and add to
 *  cart / order now. Shared by the quick view and the product page. */
export default function BuyForm({
  storeSlug,
  product,
  stickyBar,
  onAdded,
}: {
  storeSlug: string;
  product: BuyProduct;
  /** Purchase bar on phones once the main button scrolls away. */
  stickyBar?: boolean;
  onAdded?: () => void;
}) {
  const router = useRouter();
  const { add, pending } = useAddToCart(storeSlug);
  const briefOn = useOptionalStoreTheme()?.layout.brief !== false;
  const [buying, setBuying] = useState(false);
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<{ size: string | null; color: string | null }>({ size: null, color: null });
  const [brand, setBrand] = useState("");
  const [brief, setBrief] = useState("");
  const [missing, setMissing] = useState<OptionKey[]>([]);
  const [showBar, setShowBar] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);

  const service = useMemo(() => readService(product.attributes), [product.attributes]);
  const askBrief = briefOn && service.isService;

  const inStock = product.stock > 0;
  const tier = tierFor(product.wholesaleOptions ?? null, qty);
  const unit = tier?.price ?? product.price;
  const required: OptionKey[] = [...(product.colors.length ? (["color"] as const) : []), ...(product.sizes.length ? (["size"] as const) : [])];
  const summary = [selected.color, selected.size, brand.trim()].filter(Boolean).join(" · ");

  useEffect(() => {
    if (!stickyBar || !inStock) return;
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting), { rootMargin: "0px 0px 100000px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [stickyBar, inStock]);

  const validate = () => {
    const miss = required.filter((k) => !selected[k]);
    setMissing(miss);
    if (miss.length) {
      document.getElementById(`buy-${product.id}-${miss[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return null;
    }
    const f: Record<string, string> = {};
    if (selected.color) f.color = selected.color;
    if (selected.size) f.size = selected.size;
    if (askBrief && brand.trim()) f[BRAND_NAME_KEY] = brand.trim();
    if (askBrief && brief.trim()) f[BRIEF_KEY] = brief.trim();
    return f;
  };

  const addToCart = async () => {
    const f = validate();
    if (!f) return;
    const res = await add(product.id, f, qty);
    if (!res.ok) return msToast.error(res.message);
    onAdded?.();
    openCart();
  };

  const buyNow = async () => {
    const f = validate();
    if (!f) return;
    setBuying(true);
    const res = await add(product.id, f, qty);
    if (!res.ok) {
      setBuying(false);
      return msToast.error(res.message);
    }
    router.push(storeHref(storeSlug, "/checkout"));
  };

  const choose = <K extends OptionKey>(k: K, v: (typeof selected)[K]) => {
    setSelected((s) => ({ ...s, [k]: s[k] === v ? null : v }));
    setMissing((m) => m.filter((x) => x !== k));
  };

  if (!inStock) {
    return (
      <div className="space-y-4">
        <button type="button" disabled className={btn({ variant: "outline", size: "lg", full: true })}>
          {st("خلص من المخزن حاليًا")}
        </button>
        <p className="text-sm leading-6 text-(--ms-ink-2)">{st("خلص دلوقتي. اسأل المتجر على واتساب عن ميعاد رجوعه، أو شوف حاجة قريبة منه تحت.")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {(["color", "size"] as const)
        .filter((k) => required.includes(k))
        .map((k) => (
          <OptionGroup
            key={k}
            id={`buy-${product.id}-${k}`}
            kind={k}
            values={k === "color" ? product.colors : product.sizes}
            selected={selected[k]}
            onSelect={(v) => choose(k, v)}
            error={missing.includes(k)}
          />
        ))}

      {askBrief && <BriefGroup id={`buy-${product.id}-brief`} brand={brand} brief={brief} onBrand={setBrand} onBrief={setBrief} />}

      {product.wholesaleOptions && product.wholesaleOptions.length > 0 && (
        <fieldset className="ms-opt-group">
          <legend className="ms-opt-legend">{st("اشتري أكتر ووفّر")}</legend>
          <div className="ms-optgrid">
            {product.wholesaleOptions.map((t) => {
              const on = tier === t;
              const save = product.price > t.price ? Math.round(((product.price - t.price) / product.price) * 100) : 0;
              return (
                <button key={t.minQty} type="button" aria-pressed={on} onClick={() => setQty(Math.min(product.stock, t.minQty))} className="ms-optbox ms-optbox--tier" data-on={on}>
                  <span className="block font-semibold">{t.maxQty ? st("{0}–{1} قطعة", num(t.minQty), num(t.maxQty)) : st("{0} أو أكتر", num(t.minQty))}</span>
                  <span className="block text-xs text-(--ms-ink-2)">
                    {st("{0} للواحدة", formatPrice(t.price))}
                    {save > 0 && st(" · وفّر {0}٪", num(save))}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div ref={ctaRef} className="space-y-3">
        <div className="flex items-stretch gap-3">
          <Qty value={qty} max={product.stock} onChange={setQty} disabled={pending} />
          <button type="button" onClick={addToCart} disabled={pending} className={btn({ size: "lg", className: "flex-1" })}>
            {pending && !buying && <Loader2 className="animate-spin" />}
            {askBrief ? st("أضف الخدمة للسلة") : st("أضف للسلة")}
            {qty > 1 || tier ? <span className="ms-btn-meta">· {formatPrice(unit * qty)}</span> : null}
          </button>
        </div>
        <button type="button" onClick={buyNow} disabled={pending} className={btn({ variant: "outline", size: "lg", full: true })}>
          {buying && <Loader2 className="animate-spin" />}
          {st("اطلب دلوقتي")}
        </button>
      </div>

      {stickyBar && (
        <div aria-hidden={!showBar} inert={!showBar} className="ms-buybar lg:hidden" data-show={showBar}>
          <div className="ms-wrap flex items-center gap-3 py-2.5">
            <span className="ms-plate relative size-12 shrink-0 overflow-hidden">
              <PlateImage src={product.image} sizes="48px" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-(--ms-ink-2)">{summary || product.name}</p>
              <p className="ms-price text-base">{formatPrice(unit * qty)}</p>
            </div>
            <button type="button" onClick={addToCart} disabled={pending} className={btn({ className: "px-5" })}>
              {pending && <Loader2 className="animate-spin" />}
              {st("أضف للسلة")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
