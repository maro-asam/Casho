"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";

import { GetStoreFinderAction } from "@/actions/store/storefront-products.actions";
import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { finderWorks, rideName, rideParam, type FitFacet } from "@/lib/products/fitment";
import { cn } from "@/lib/utils";
import { FINDER_EVENT } from "../lib/events";
import { WS_PORTAL } from "../ui";
import FinderForm from "./FinderForm";
import { useRide } from "./use-ride";
import { st } from "@/lib/i18n/storefront";

/** The finder from anywhere (header chip, card, product page), with the
 *  models saved before. Its lists load the first time it opens. */
export default function FinderDialog({ storeSlug, dir }: { storeSlug: string; dir: "rtl" | "ltr" }) {
  const [open, setOpen] = useState(false);
  const [facets, setFacets] = useState<FitFacet[] | null>(null);
  const { rides, save, forget } = useRide(storeSlug);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      GetStoreFinderAction(storeSlug).then(setFacets).catch(() => setFacets([]));
    };
    window.addEventListener(FINDER_EVENT, onOpen);
    return () => window.removeEventListener(FINDER_EVENT, onOpen);
  }, [storeSlug]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn(WS_PORTAL, "ws-scrim fixed inset-0 z-50")} />
        <Dialog.Content
          dir={dir}
          aria-describedby={undefined}
          className={cn(WS_PORTAL, "ws-modal ws-modal--sheet ws-finddlg fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto bg-(--ws-sheet) p-5 outline-none sm:p-7 lg:inset-0 lg:m-auto lg:h-fit lg:w-[min(30rem,calc(100vw-4rem))]")}
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <Dialog.Title className="ws-h3">{st("الموديل بتاعك")}</Dialog.Title>
            <Dialog.Close className="ws-icon -me-2" aria-label={st("إغلاق")}>
              <X />
            </Dialog.Close>
          </div>
          {rides.length > 0 && (
            <ul className="ws-rides">
              {rides.map(({ raw, ride }, i) => (
                <li key={raw} data-on={i === 0 || undefined}>
                  <Link
                    href={buildStoreUrl(storeSlug, `/products?fit=${encodeURIComponent(rideParam(ride))}`)}
                    onClick={() => {
                      save(ride);
                      setOpen(false);
                    }}
                  >
                    {rideName(ride)}
                  </Link>
                  <button type="button" onClick={() => forget(raw)} aria-label={st("شيل {0}", rideName(ride))}>
                    <X aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {facets === null ? (
            <div className="space-y-3" aria-busy>
              <div className="ws-skel h-14" />
              <div className="ws-skel h-14" />
              <div className="ws-skel h-12" />
            </div>
          ) : finderWorks(facets) ? (
            <FinderForm storeSlug={storeSlug} facets={facets} onDone={() => setOpen(false)} />
          ) : (
            <p className="text-sm leading-7 text-(--ws-ink-2)">{st("المتجر لسه ما حددش الموديلات اللي منتجاته بتناسبها.")}</p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
