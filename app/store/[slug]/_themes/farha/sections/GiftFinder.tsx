"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { productsQueryString } from "@/lib/products-query";
import type { CategoryLink, ProductCardData } from "../../types";
import { budgetTiers, giftHelpMessage, inBudget, waWith, type Budget } from "../lib/farha";
import { Bow, Hand, PlateImage, PriceTag, Ribbon, TextLink, Wrap, num } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

const budgetLabel = (b: Budget) => (b.min === 0 ? st("أقل من {0}", formatPrice(b.max)) : b.max === 0 ? st("أكتر من {0}", formatPrice(b.min)) : st("{0} – {1}", formatPrice(b.min), formatPrice(b.max)));

/** Casho Farha's gift finder: a wrapped panel where the shopper picks a
 *  budget (cut from the store's real prices into thirds) and a kind (its real
 *  categories); the gifts that fit show at once on tags, the full listing is
 *  one tap away with the same filters, and anyone still unsure can hand the
 *  question to the store's WhatsApp. Nothing here is invented. */
export default function GiftFinder({
  products,
  categories,
  storeSlug,
  storeName,
  whatsappHref,
}: {
  products: ProductCardData[];
  categories: CategoryLink[];
  storeSlug: string;
  storeName: string;
  whatsappHref: string | null;
}) {
  const tiers = useMemo(() => budgetTiers(products.map((p) => p.price)), [products]);
  const kinds = categories.filter((c) => c.productCount > 0).slice(0, 8);
  const [budget, setBudget] = useState<number | null>(null);
  const [kind, setKind] = useState<string | null>(null);

  const b = budget !== null ? tiers[budget] : null;
  const k = kind ? (kinds.find((c) => c.slug === kind) ?? null) : null;
  const matches = products.filter((p) => p.stock > 0 && (!b || inBudget(p.price, b)) && (!k || p.categoryName === k.name)).slice(0, 4);
  const listing = buildStoreUrl(storeSlug, `/products${productsQueryString({ category: k?.slug ?? "", minPrice: b?.min ?? 0, maxPrice: b?.max ?? 0, inStock: true })}`);
  const help = whatsappHref ? waWith(whatsappHref, giftHelpMessage(storeName, b ? budgetLabel(b) : undefined, k?.name)) : null;
  let step = 0;

  return (
    <section aria-label={st("مساعد الهدايا")} className="fr-section fr-finder-band">
      <Wrap>
        <div className="fr-finder fr-reveal">
          <Ribbon dir="h" className="fr-finder-ribbon" />
          <Bow className="fr-finder-bow" />
          <div className="fr-finder-grid">
            <div className="min-w-0">
              <Hand as="p" className="fr-kicker">
                {st("مساعد الهدايا")}
              </Hand>
              <h2 className="fr-display mt-2 text-balance">{st("مش عارف تجيب إيه؟")}</h2>
              <p className="fr-lead mt-3 max-w-md">{st("قولنا ميزانيتك ونوع الهدية، ونطلعلك المناسب على طول.")}</p>

              {tiers.length > 0 && (
                <fieldset className="fr-finder-step">
                  <legend>
                    <span className="fr-finder-n">{num(++step)}</span>
                    {st("الميزانية")}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {tiers.map((t, i) => (
                      <button key={i} type="button" aria-pressed={budget === i} onClick={() => setBudget(budget === i ? null : i)} className="fr-chip fr-chip--tag">
                        {budgetLabel(t)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {kinds.length > 0 && (
                <fieldset className="fr-finder-step">
                  <legend>
                    <span className="fr-finder-n">{num(++step)}</span>
                    {st("نوع الهدية")}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {kinds.map((c) => (
                      <button key={c.id} type="button" aria-pressed={kind === c.slug} onClick={() => setKind(kind === c.slug ? null : c.slug)} className="fr-chip">
                        {c.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {help && (
                <a href={help} target="_blank" rel="noopener noreferrer" className="fr-link mt-8 text-[0.9375rem]">
                  <MessageCircle aria-hidden className="size-4" />
                  <span className="fr-underline">{st("محتار؟ نختار معاك على واتساب")}</span>
                </a>
              )}
            </div>

            <div className="min-w-0" aria-live="polite">
              {matches.length > 0 ? (
                <ul className="fr-finder-results" data-n={matches.length}>
                  {matches.map((p) => (
                    <li key={p.id} className="fr-fade min-w-0">
                      <Link href={buildStoreUrl(storeSlug, `/products/${p.slug}`)} className="fr-mini group">
                        <span className="fr-plate fr-mini-media">
                          <PlateImage src={p.image} sizes="(max-width: 768px) 45vw, 15rem" className="fr-zoom" />
                          <PriceTag price={p.price} compareAt={p.compareAtPrice} className="fr-mini-tag" />
                        </span>
                        <span className="fr-mini-name">{p.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="fr-finder-none">
                  <p className="fr-h3">{st("مفيش هدايا هنا بالاختيار ده")}</p>
                  <p className="mt-2 text-sm text-(--fr-ink-2)">{st("غيّر الميزانية أو النوع، أو شوف كل المتاح بنفس الاختيار.")}</p>
                </div>
              )}
              <div className="mt-6 flex justify-center">
                <TextLink href={listing}>{b || k ? st("شوف كل الاختيارات") : st("كل الهدايا")}</TextLink>
              </div>
            </div>
          </div>
        </div>
      </Wrap>
    </section>
  );
}
