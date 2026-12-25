"use client";

import { useSyncExternalStore } from "react";
import { CalendarCheck } from "lucide-react";

import { st, storeIntlLocale } from "@/lib/i18n/storefront";

const noop = () => () => {};

/** «اطلب النهارده، يوصلك من … لـ …»: the date range from the store's real
 *  shipping methods (the fastest one's days, to the slowest one's), counted
 *  from today on the shopper's own clock. Rendered in the browser only, so a
 *  cached page never shows yesterday's dates. No method with days → nothing. */
export default function Arrival({ minDays, maxDays }: { minDays: number; maxDays: number }) {
  const today = useSyncExternalStore(noop, () => new Date().toDateString(), () => null);
  if (!today) return <p className="cl-arrival" aria-hidden />;
  const fmt = new Intl.DateTimeFormat(storeIntlLocale(), { weekday: "long", day: "numeric", month: "long" });
  const at = (days: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return fmt.format(d);
  };
  return (
    <p className="cl-arrival">
      <CalendarCheck aria-hidden />
      <span>{minDays === maxDays ? st("اطلب النهارده ويوصلك {0} تقريبًا", at(minDays)) : st("اطلب النهارده ويوصلك بين {0} و{1}", at(minDays), at(maxDays))}</span>
    </p>
  );
}
