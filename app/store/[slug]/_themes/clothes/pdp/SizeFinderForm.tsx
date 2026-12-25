"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { estimateSize, storeLabelFor, toLatinDigits, type Fit } from "../lib/clothes";
import { num } from "../ui";
import { st } from "@/lib/i18n/storefront";

const read = (v: string) => Number(toLatinDigits(v).replace(",", ".").trim());

/** Height + weight → an approximate letter size. `sizes` are the sizes on
 *  offer (this piece's, or the store's); `hrefFor` links the result to the
 *  pieces in that size. Says it's approximate and points to the chart. */
export default function SizeFinderForm({
  sizes,
  hrefFor,
  fit: fitProp,
  onFit,
  compact,
}: {
  sizes: string[];
  hrefFor?: (label: string) => string;
  /** Controlled fit (the size guide shares it with its chart). */
  fit?: Fit;
  onFit?: (fit: Fit) => void;
  compact?: boolean;
}) {
  const id = useId();
  const [ownFit, setOwnFit] = useState<Fit>("women");
  const fit = fitProp ?? ownFit;
  const setFit = (f: Fit) => (onFit ? onFit(f) : setOwnFit(f));
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const h = read(height);
  const w = read(weight);
  const filled = height.trim() !== "" && weight.trim() !== "";
  const result = filled ? estimateSize(h, w, fit) : null;
  const label = result ? storeLabelFor(result.size, sizes) : null;
  const roomyLabel = result?.roomy ? storeLabelFor(result.roomy, sizes) : null;

  return (
    <div className="cl-finder" data-compact={compact || undefined}>
      {!fitProp && (
        <div role="radiogroup" aria-label={st("المقاسات")} className="cl-seg">
          {(["women", "men"] as const).map((f) => (
            <button key={f} type="button" role="radio" aria-checked={fit === f} onClick={() => setFit(f)} className="cl-seg-btn">
              {f === "women" ? st("حريمي") : st("رجالي")}
            </button>
          ))}
        </div>
      )}
      <div className="cl-finder-fields">
        <label htmlFor={`${id}-h`} className="cl-finder-field">
          <span>{st("الطول")}</span>
          <span className="cl-finder-input">
            <input id={`${id}-h`} inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} placeholder={fit === "women" ? "162" : "175"} className="cl-num" />
            <small>{st("سم")}</small>
          </span>
        </label>
        <label htmlFor={`${id}-w`} className="cl-finder-field">
          <span>{st("الوزن")}</span>
          <span className="cl-finder-input">
            <input id={`${id}-w`} inputMode="numeric" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder={fit === "women" ? "60" : "75"} className="cl-num" />
            <small>{st("كجم")}</small>
          </span>
        </label>
      </div>

      <div className="cl-finder-result" aria-live="polite">
        {!filled ? (
          <p className="text-sm text-(--cl-ink-2)">{st("اكتب طولك ووزنك ونقولك مقاسك التقريبي.")}</p>
        ) : !result ? (
          <p className="text-sm text-(--cl-error)">{st("اكتب الطول بالسنتيمتر (١٤٠–٢١٥) والوزن بالكيلو (٣٥–٢٠٠).")}</p>
        ) : (
          <>
            <p className="cl-finder-size">
              <span className="text-sm text-(--cl-ink-2)">{st("مقاسك التقريبي")}</span>
              <strong dir="ltr">{label ?? result.size}</strong>
            </p>
            {result.roomy && (
              <p className="text-sm text-(--cl-ink-2)">
                {st("لو بتحب اللبس الواسع:")} <strong dir="ltr" className="text-(--cl-ink)">{roomyLabel ?? result.roomy}</strong>
              </p>
            )}
            {sizes.length > 0 && !label && <p className="text-sm text-(--cl-ink-2)">{st("المقاس ده مش متاح هنا دلوقتي — اسأل المتجر على أقرب مقاس.")}</p>}
            {label && hrefFor && (
              <Link href={hrefFor(label)} className="cl-link mt-1 text-sm">
                <span className="cl-underline">{st("شوف القطع المتاحة بمقاس {0}", label)}</span>
              </Link>
            )}
          </>
        )}
      </div>
      <p className="text-xs leading-6 text-(--cl-ink-3)">
        {st("تقدير تقريبي حسب المقاسات المعتادة — الموديلات بتختلف، فقارن بجدول المقاسات. لو بين مقاسين، خد الأكبر.")}
        {result && <span className="sr-only">{num(h)}</span>}
      </p>
    </div>
  );
}
