"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoryLink } from "../../types";
import { occasionCategory, occasionMessage, occasionName, upcomingOccasions, waWith } from "../lib/farha";
import { useToday } from "../lib/today";
import { Band, Ribbon, SectionHead, Wrap, days, delay } from "../ui";
import { lazyStoreIntl, st } from "@/lib/i18n/storefront";

const dayNum = lazyStoreIntl.date({ day: "numeric", timeZone: "UTC" });
const month = lazyStoreIntl.date({ month: "long", timeZone: "UTC" });
const weekday = lazyStoreIntl.date({ weekday: "long", timeZone: "UTC" });

/** Casho Farha's own section: the next occasions on a real calendar — each a
 *  torn-off calendar page with its day, the days left and, when the store has
 *  a category named for it, a way straight to those gifts (otherwise the
 *  whole store, or a WhatsApp ask). Hijri days follow the moon sighting, so
 *  they say "تقريبًا". The shopper's own day counts, not the server's. */
export default function Occasions({ categories, storeSlug, storeName, whatsappHref, serverDay }: { categories: CategoryLink[]; storeSlug: string; storeName: string; whatsappHref: string | null; serverDay: string }) {
  const today = useToday(serverDay);
  const list = upcomingOccasions(today, 4);
  if (list.length === 0) return null;

  return (
    <Band tone="alt" className="fr-section fr-occasions">
      <Wrap>
        <SectionHead kicker={st("مواعيد بتفرق")} title={st("المناسبات الجاية")} note={st("جهّز هديتك بدري، وخليها توصل في ميعادها.")} />
        <ol className="fr-cals">
          {list.map((o, i) => {
            const d = new Date(o.date);
            const name = occasionName(o.id);
            const cat = occasionCategory(o.id, categories);
            const left = o.days === 0 ? st("النهارده!") : o.days === 1 ? st("بكرة") : st("فاضل {0}", days(o.days));
            return (
              <li key={o.id} className="fr-reveal min-w-0" style={delay(i)}>
                <article className="fr-cal" data-next={i === 0 || undefined}>
                  <header className="fr-cal-top">
                    <Ribbon dir="h" className="fr-cal-ribbon" />
                    <span aria-hidden className="fr-cal-rings">
                      <i />
                      <i />
                    </span>
                    <span className="fr-cal-month">{month.format(d)}</span>
                  </header>
                  <div className="fr-cal-body">
                    <p className="fr-cal-day fr-num">{dayNum.format(d)}</p>
                    <p className="fr-cal-weekday">
                      {weekday.format(d)}
                      {o.approx && <span className="fr-cal-approx">{" · "}{st("تقريبًا")}</span>}
                    </p>
                    <h3 className="fr-cal-name">{name}</h3>
                    <p className="fr-cal-left" data-soon={o.days <= 14 || undefined}>
                      {left}
                    </p>
                  </div>
                  <footer className="fr-cal-foot">
                    {cat ? (
                      <Link href={buildStoreUrl(storeSlug, `/categories/${cat.slug}`)} className="fr-link fr-cover-link">
                        <span className="fr-underline">{st("هدايا {0}", name)}</span>
                      </Link>
                    ) : whatsappHref ? (
                      <a href={waWith(whatsappHref, occasionMessage(storeName, name))} target="_blank" rel="noopener noreferrer" className="fr-link fr-cover-link">
                        <MessageCircle aria-hidden className="size-4" />
                        <span className="fr-underline">{st("اطلب هدية للمناسبة")}</span>
                      </a>
                    ) : (
                      <Link href={buildStoreUrl(storeSlug, "/products")} className="fr-link fr-cover-link">
                        <span className="fr-underline">{st("اختار هديتك")}</span>
                      </Link>
                    )}
                  </footer>
                </article>
              </li>
            );
          })}
        </ol>
        {list.some((o) => o.approx) && <p className="fr-cals-note">{st("مواعيد المناسبات الهجري تقريبية وبتتأكد برؤية الهلال.")}</p>}
      </Wrap>
    </Band>
  );
}
