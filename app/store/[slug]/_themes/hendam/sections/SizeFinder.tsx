"use client";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import SizeFinderForm from "../pdp/SizeFinderForm";
import { Band, Kicker, Wrap, delay } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** "اعرف مقاسك" on the home page: the shopper types height and weight and
 *  gets an approximate size, then the store's pieces in that size. The sizes
 *  come from the store's own products (`sizes`, with the store's spelling). */
export default function SizeFinder({ storeSlug, sizes }: { storeSlug: string; sizes: string[] }) {
  return (
    <Band tone="alt" className="hd-section">
      <Wrap className="hd-fit">
        <div className="hd-fit-copy">
          <Kicker className="hd-reveal">{st("المقاس الصح من أول مرة")}</Kicker>
          <h2 className="hd-h1 hd-reveal mt-2 text-balance" style={delay(1)}>
            {st("اعرف مقاسك")}
          </h2>
          <p className="hd-lead hd-reveal mt-4 max-w-md text-balance" style={delay(2)}>
            {st("اكتب طولك ووزنك ونقولك مقاسك التقريبي، وتشوف القطع المتاحة بيه على طول.")}
          </p>
          <ul className="hd-fit-scale hd-reveal" style={delay(3)} aria-hidden>
            {sizes.slice(0, 7).map((s) => (
              <li key={s} dir="ltr">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="hd-fit-card hd-reveal" style={delay(2)}>
          <SizeFinderForm sizes={sizes} hrefFor={(label) => buildStoreUrl(storeSlug, `/products?size=${encodeURIComponent(label)}`)} />
        </div>
      </Wrap>
    </Band>
  );
}
