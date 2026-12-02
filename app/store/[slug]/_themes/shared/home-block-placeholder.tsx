"use client";

import { useSyncExternalStore } from "react";
import { ImagePlus } from "lucide-react";

import { st } from "@/lib/i18n/storefront";

const noop = () => () => {};

/** A block that has nothing to show yet: a dashed box to click inside the
 *  Studio canvas, nothing at all for shoppers. */
export function HomeBlockPlaceholder({ kind }: { kind: "image" | "banner" }) {
  const framed = useSyncExternalStore(
    noop,
    () => window.self !== window.top,
    () => false,
  );
  if (!framed) return null;
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8">
      <div className="grid min-h-40 place-items-center content-center gap-1.5 rounded-[var(--radius)] border-2 border-dashed border-current/25 p-6 text-center opacity-75">
        <ImagePlus className="size-6" strokeWidth={1.6} />
        <p className="text-base font-medium">{kind === "image" ? st("صورة عرضية") : st("بانر")}</p>
        <p className="text-sm opacity-80">{kind === "image" ? st("اضغط هنا وارفع صورتك.") : st("اضغط هنا وحط صورتك وكلامك.")}</p>
      </div>
    </div>
  );
}
