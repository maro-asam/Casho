import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { Band, SectionHead, Wrap, num, delay } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** «الماركات اللي عندنا» (home section `showBrands`, this theme only): the
 *  brands typed on the store's products as name plates with their real counts,
 *  each opening its products. Names only: no logos are borrowed. */
export default function Brands({ brands, storeSlug }: { brands: { name: string; count: number }[]; storeSlug: string }) {
  return (
    <Band tone="alt" className="ws-section ws-section--tight">
      <Wrap>
        <SectionHead title={st("الماركات اللي عندنا")} />
        <ul className="ws-brands">
          {brands.slice(0, 12).map((b, i) => (
            <li key={b.name} className="ws-reveal" style={delay(Math.min(i, 7))}>
              <Link href={buildStoreUrl(storeSlug, `/products?brand=${encodeURIComponent(b.name)}`)}>
                <bdi>{b.name}</bdi>
                <span>{st("{0} منتج", num(b.count))}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Wrap>
    </Band>
  );
}
