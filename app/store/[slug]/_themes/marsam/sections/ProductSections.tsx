import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { ProductCardData } from "../../types";
import ProductCard, { CardTag, cardService } from "../product/ProductCard";
import QuickAdd from "../product/QuickAdd";
import Rail from "../product/Rail";
import { Band, DimBadge, FileChips, FrameLabel, Handles, PlateImage, Price, Rating, SectionHead, ServiceFacts, TextLink, Wrap, delay, num, num2 } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** The studio's picks as a bento: the lead featured product as a big
 *  selected frame with a floating inspector card (what it is, what you get,
 *  the price), the next four as frames beside it. Phones stack them. */
export function Spotlight({ products, storeSlug, href }: { products: ProductCardData[]; storeSlug: string; href: string }) {
  const [lead, ...rest] = products;
  const four = rest.slice(0, 4);
  const leadHref = buildStoreUrl(storeSlug, `/products/${lead.slug}`);
  const service = cardService(lead);

  return (
    <Band tone="dots" className="ms-section">
      <Wrap>
        <SectionHead kicker={st("مختارات")} index={2} title={st("أعمال بنحبها")} note={st("اللي بننصح بيه دلوقتي.")} href={href} />
        <div className="ms-bento" data-n={four.length}>
          <article className="ms-bento-lead ms-reveal group">
            <p className="ms-card-frame" aria-hidden>
              <span className="ms-card-hash">#</span>
              <span className="truncate">{lead.name}</span>
            </p>
            <div className="ms-bento-media">
              <PlateImage src={lead.image} sizes="(max-width: 1024px) 100vw, 50vw" className="ms-card-img has-swap" priority />
              {lead.hoverImage && <Image src={lead.hoverImage} alt="" fill sizes="(max-width: 1024px) 100vw, 50vw" loading="lazy" className="ms-card-img2 object-cover" />}
              <Handles />
              <CardTag product={lead} className="ms-card-tag" />
              <div className="ms-bento-insp">
                <FrameLabel>{lead.categoryName || st("مختار")}</FrameLabel>
                <h3 className="ms-h3 mt-2 text-balance">
                  <Link href={leadHref} className="ms-cover-link">
                    {lead.name}
                  </Link>
                </h3>
                {service.isService ? <ServiceFacts profile={service} max={3} className="mt-3" /> : lead.rating ? <Rating value={lead.rating.average} count={lead.rating.count} className="mt-3" /> : null}
                {service.formats.length > 0 && <FileChips formats={service.formats} max={5} className="mt-3" />}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <Price price={lead.price} compareAt={lead.compareAtPrice} size="lg" />
                  <div className="relative z-[2]">
                    <QuickAdd storeSlug={storeSlug} product={lead} service={service.isService} className="ms-quick--inline" />
                  </div>
                </div>
              </div>
            </div>
          </article>
          {four.map((x, i) => (
            <div key={x.id} className="ms-bento-cell min-w-0">
              <ProductCard product={x} storeSlug={storeSlug} index={i + 1} sizes="(max-width: 768px) 50vw, 22vw" />
            </div>
          ))}
        </div>
      </Wrap>
    </Band>
  );
}

/** A strip of regular frames. */
export function ShelfRow({ products, storeSlug, title, kicker, index, href, tone = "page" }: { products: ProductCardData[]; storeSlug: string; title: string; kicker?: string; index?: number; href?: string; tone?: "page" | "alt" }) {
  return (
    <Band tone={tone} className="ms-section">
      <Rail label={title} title={title} kicker={kicker} index={index} href={href} listClassName="ms-shelf--cards">
        {products.map((p, i) => (
          <li key={p.id} className="min-w-0">
            <ProductCard product={p} storeSlug={storeSlug} index={i} sizes="(max-width: 768px) 62vw, 18rem" />
          </li>
        ))}
      </Rail>
    </Band>
  );
}

/** Best sellers as a strip, each frame named by its rank — the order comes
 *  from real sales. */
export function BestSellers({ products, storeSlug, title, max = 8, href }: { products: ProductCardData[]; storeSlug: string; title: string; max?: number; href: string }) {
  const list = products.slice(0, max);
  return (
    <Band className="ms-section">
      <Rail label={title} title={title} kicker={st("الأكثر طلبًا")} href={href} listClassName="ms-shelf--cards">
        {list.map((p, i) => (
          <li key={p.id} className="ms-ranked min-w-0">
            <span aria-hidden className="ms-rank">
              #{num2(i + 1)}
            </span>
            <span className="sr-only">{st("رقم {0}", num(i + 1))}</span>
            <ProductCard product={p} storeSlug={storeSlug} index={i} sizes="(max-width: 768px) 62vw, 18rem" />
          </li>
        ))}
      </Rail>
    </Band>
  );
}

/** Limited-time offers on the ink band: the merchant's timer as a timecode
 *  over a timeline whose playhead runs, real discounts and — when nearly
 *  gone — the real count left. */
export function DealsBand({ products, storeSlug, title, lowStock, timer }: { products: ProductCardData[]; storeSlug: string; title: string; lowStock?: boolean; timer?: ReactNode }) {
  const list = products.slice(0, 10);
  const cards = list.map((p, i) => (
    <li key={p.id} className="min-w-0">
      <ProductCard product={p} storeSlug={storeSlug} index={i} sizes="(max-width: 768px) 62vw, 18rem" />
      {lowStock && p.stock > 0 && p.stock <= 5 && <p className="ms-mono mt-2 text-center text-xs text-(--ms-sel-hi)">{st("باقي {0} بس", num(p.stock))}</p>}
    </li>
  ));
  const head = (
    <div className="min-w-0">
      <FrameLabel className="ms-reveal">{st("لفترة محدودة")}</FrameLabel>
      <h2 className="ms-display-lg ms-reveal mt-3 max-w-[16ch] text-balance" style={delay(1)}>
        {title}
      </h2>
      {timer && (
        <div className="ms-reveal mt-8" style={delay(2)}>
          {timer}
        </div>
      )}
    </div>
  );
  return (
    <Band tone="ink" aria-label={title} className="ms-section ms-deals">
      <div aria-hidden className="ms-playhead-track">
        <span className="ms-playhead" />
      </div>
      {list.length <= 3 ? (
        <Wrap className="ms-deals-few">
          {head}
          <ul className="ms-deals-grid" data-n={list.length}>
            {cards}
          </ul>
        </Wrap>
      ) : (
        <>
          <Wrap>{head}</Wrap>
          <Rail label={title} className="mt-10" listClassName="ms-shelf--cards">
            {cards}
          </Rail>
        </>
      )}
    </Band>
  );
}

/** Packages side by side: the same kind of product (one category) in up to
 *  four columns, cheapest first, and a row for every detail any of them
 *  gives — delivery, revisions, files, what's included — so the difference is
 *  one glance. Built from the merchant's own product details. */
export function Packages({ products, storeSlug, category }: { products: ProductCardData[]; storeSlug: string; category: string }) {
  const cols = products.map((p) => ({ p, s: cardService(p) }));
  const keys = [...new Set(cols.flatMap(({ s }) => s.rest.map((a) => a.key)))].slice(0, 6);
  const rows: { label: string; cell: (c: (typeof cols)[number]) => ReactNode }[] = [];
  const dash = <span className="ms-pk-none">—</span>;
  if (cols.some((c) => c.s.delivery)) rows.push({ label: st("مدة التسليم"), cell: ({ s }) => (s.delivery ? <ServiceFacts profile={{ ...s, revisions: null, concepts: null }} /> : dash) });
  if (cols.some((c) => c.s.concepts)) rows.push({ label: st("المقترحات"), cell: ({ s }) => (s.concepts ? <b className="ms-num">{s.concepts.count ? num(s.concepts.count) : s.concepts.label}</b> : dash) });
  if (cols.some((c) => c.s.revisions)) rows.push({ label: st("التعديلات"), cell: ({ s }) => (s.revisions ? <ServiceFacts profile={{ ...s, delivery: null, concepts: null }} /> : dash) });
  if (cols.some((c) => c.s.formats.length)) rows.push({ label: st("الملفات"), cell: ({ s }) => (s.formats.length ? <FileChips formats={s.formats} max={6} /> : dash) });
  for (const k of keys) rows.push({ label: k, cell: ({ s }) => s.rest.find((a) => a.key === k)?.value ?? dash });
  if (cols.some((c) => c.s.includes.length))
    rows.push({
      label: st("بيشمل"),
      cell: ({ s }) =>
        s.includes.length ? (
          <ul className="ms-pk-list">
            {s.includes.slice(0, 8).map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        ) : (
          dash
        ),
    });
  const top = cols.reduce((a, b) => (b.p.price > a.p.price ? b : a));

  return (
    <Band tone="alt" className="ms-section">
      <Wrap>
        <SectionHead kicker={category} index={3} title={st("قارن الباقات واختار")} note={st("نفس الخدمة بمستويات مختلفة — شوف الفرق في سطر.")} />
        <div className="ms-pk" style={{ ["--cols" as string]: cols.length }}>
          {cols.map((c, i) => {
            const href = buildStoreUrl(storeSlug, `/products/${c.p.slug}`);
            const isTop = c === top && cols.length > 2;
            return (
              <article key={c.p.id} className="ms-pk-col ms-reveal" style={delay(i)} data-top={isTop || undefined}>
                <header className="ms-pk-head">
                  <p className="ms-mono text-[0.6875rem] text-(--ms-ink-3)">{num2(i + 1)}</p>
                  <h3 className="ms-h3 mt-1 text-balance">
                    <Link href={href} className="ms-cover-link">
                      {c.p.name}
                    </Link>
                  </h3>
                  {isTop && <DimBadge className="ms-pk-badge">{st("الأشمل")}</DimBadge>}
                  <p className="ms-pk-price">
                    {formatPrice(c.p.price)}
                    {c.p.compareAtPrice && c.p.compareAtPrice > c.p.price && <s>{formatPrice(c.p.compareAtPrice)}</s>}
                  </p>
                </header>
                <dl className="ms-pk-rows">
                  {rows.map((r) => (
                    <div key={r.label} className="ms-pk-row">
                      <dt>{r.label}</dt>
                      <dd>{r.cell(c)}</dd>
                    </div>
                  ))}
                </dl>
                <div className="ms-pk-foot">
                  <Link href={href} className={isTop ? "ms-btn ms-btn--accent ms-btn--full" : "ms-btn ms-btn--outline ms-btn--full"}>
                    {st("اختار الباقة")}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-6 text-center">
          <TextLink href={buildStoreUrl(storeSlug, "/products")}>{st("كل الخدمات")}</TextLink>
        </p>
      </Wrap>
    </Band>
  );
}
