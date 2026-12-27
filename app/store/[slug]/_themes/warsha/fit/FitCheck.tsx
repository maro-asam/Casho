"use client";

import { Check, CircleHelp, MessageCircle, ScanSearch } from "lucide-react";

import { fitsRide, rideName, type Fit } from "@/lib/products/fitment";
import { askFitMessage, waWith } from "../lib/warsha";
import { openFinder } from "../lib/events";
import { useRide } from "./use-ride";
import { st } from "@/lib/i18n/storefront";

/** The answer a parts shopper came for, above the buy button: fits your model,
 *  isn't listed for it (ask before buying), or pick your model. It only says
 *  what the merchant's list says: a model that isn't on it is "not listed",
 *  never "doesn't fit". */
export default function FitCheck({ storeSlug, productName, fits, universal, waHref }: { storeSlug: string; productName: string; fits: Fit[]; universal: boolean; waHref: string | null }) {
  const { ride } = useRide(storeSlug);
  if (!universal && fits.length === 0) return null;

  if (universal && !ride) {
    return (
      <div className="ws-fitcheck ws-fitui" data-state="yes">
        <Check aria-hidden strokeWidth={3} />
        <p>{st("يناسب كل الموديلات")}</p>
      </div>
    );
  }
  if (!ride) {
    return (
      <div className="ws-fitcheck ws-fitui" data-state="ask">
        <ScanSearch aria-hidden />
        <p>
          <strong>{st("يناسب الموديل بتاعك؟")}</strong>
          <span>{st("اختاره مرة واحدة وهنقولك على كل منتج.")}</span>
        </p>
        <button type="button" onClick={openFinder}>
          {st("اختار الموديل")}
        </button>
      </div>
    );
  }
  const yes = fitsRide({ fits, universal }, ride);
  const name = rideName(ride);
  return (
    <div className="ws-fitcheck ws-fitui" data-state={yes ? "yes" : "no"} role="status">
      {yes ? <Check aria-hidden strokeWidth={3} /> : <CircleHelp aria-hidden />}
      <p>
        <strong>{yes ? st("يناسب {0}", name) : st("{0} مش في قايمة المنتج ده", name)}</strong>
        <span>{yes ? st("حسب قايمة الموديلات اللي كاتبها المتجر.") : st("اسأل المتجر قبل ما تشتري.")}</span>
      </p>
      {!yes && waHref ? (
        <a href={waWith(waHref, askFitMessage(productName, name))} target="_blank" rel="noopener noreferrer">
          <MessageCircle aria-hidden />
          {st("اسأل")}
        </a>
      ) : (
        <button type="button" onClick={openFinder}>
          {st("غيّره")}
        </button>
      )}
    </div>
  );
}
