import type { FitFacet } from "@/lib/products/fitment";
import FinderForm from "../fit/FinderForm";
import { Wrap } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** «دوّر بالموديل» (home section `showFitFinder`, this theme only): the finder
 *  as a stamped steel plate, riding over the bottom of the hero when it comes
 *  right after it. Its lists are what the store's products really fit. */
export default function FitFinder({ facets, storeSlug }: { facets: FitFacet[]; storeSlug: string }) {
  return (
    <section className="ws-fit" aria-label={st("دوّر بالموديل")}>
      <Wrap>
        <div className="ws-fit-plate" data-tone="ink">
          {["a", "b", "c", "d"].map((k) => (
            <i key={k} aria-hidden className="ws-rivet" data-at={k} />
          ))}
          <div className="ws-fit-copy">
            <h2 className="ws-h2">{st("هات اللي يناسبك بالظبط")}</h2>
            <p>{st("اختار الموديل بتاعك، وشوف المنتجات اللي بتناسبه بس.")}</p>
          </div>
          <FinderForm storeSlug={storeSlug} facets={facets} />
        </div>
      </Wrap>
    </section>
  );
}
