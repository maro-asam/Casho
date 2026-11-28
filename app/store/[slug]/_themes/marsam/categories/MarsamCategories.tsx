import Image from "next/image";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { NibIcon } from "../icons";
import type { CategoriesIndexViewProps, CategoryViewProps } from "../../types";
import { CollectionTabs } from "../listing/MarsamListing";
import { ProductGrid } from "../product/ProductCard";
import { CategoryArt, Crumbs, Empty, FrameLabel, Handles, PageHead, TextLink, Wrap, btn, delay, num } from "../ui";
import { formatPrice, st } from "@/lib/i18n/storefront";

/** Every section as a frame on the canvas: its name above it, the count and
 *  starting price in the corner, the selection box on hover. */
export function MarsamCategoriesIndex({ store, categories }: CategoriesIndexViewProps) {
  return (
    <Wrap className="pb-20">
      <PageHead
        kicker={store.name}
        title={st("الأقسام")}
        note={categories.length > 0 ? st("عدد الأقسام: {0}", num(categories.length)) : undefined}
        crumbs={[{ label: st("الرئيسية"), href: buildStoreUrl(store.slug) }, { label: st("الأقسام") }]}
      />
      {categories.length === 0 ? (
        <Empty
          icon={<LayoutGrid />}
          title={st("مفيش أقسام لسه")}
          description={st("تقدر تتصفح كل المنتجات مباشرةً.")}
          action={
            <Link href={buildStoreUrl(store.slug, "/products")} className={btn()}>
              {st("كل المنتجات")}
            </Link>
          }
        />
      ) : (
        <ul className="ms-catgrid">
          {categories.map((c, i) => (
            <li key={c.id} className="ms-reveal min-w-0" style={delay(Math.min(i, 5))}>
              <Link href={buildStoreUrl(store.slug, `/categories/${c.slug}`)} className="ms-catframe group">
                <span className="ms-catframe-label">
                  <span aria-hidden>#</span>
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="ms-catframe-media">
                  <CategoryArt name={c.name} image={c.image} priority={i < 6} sizes="(max-width: 768px) 45vw, 22vw" className="ms-zoom" />
                  <Handles />
                  <span className="ms-catframe-count ms-num">
                    {st("{0} منتج", num(c.productCount))}
                    {c.fromPrice ? ` · ${st("من {0}", formatPrice(c.fromPrice))}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Wrap>
  );
}

export function MarsamCategory({ store, category, products, otherCategories }: CategoryViewProps) {
  const crumbs = [
    { label: st("الرئيسية"), href: buildStoreUrl(store.slug) },
    { label: st("الأقسام"), href: buildStoreUrl(store.slug, "/categories") },
    { label: category.name },
  ];
  return (
    <div className="pb-20">
      {category.image ? (
        <section className="ms-cathero">
          <Wrap className="ms-cathero-grid">
            <div className="min-w-0">
              <Crumbs items={crumbs} className="mb-6" />
              <FrameLabel className="ms-rise">{st("القسم")}</FrameLabel>
              <h1 className="ms-display-xl ms-rise mt-2 text-balance">{category.name}</h1>
              <p className="ms-rise mt-3 text-sm text-(--ms-ink-2)">{st("{0} منتج", num(products.length))}</p>
            </div>
            <span className="ms-cathero-frame ms-rise" style={delay(1)}>
              <Image src={category.image} alt="" fill priority sizes="(max-width: 768px) 60vw, 26rem" className="object-cover" />
              <Handles />
            </span>
          </Wrap>
        </section>
      ) : null}
      <Wrap>
        {!category.image && <PageHead kicker={st("القسم")} title={category.name} note={st("{0} منتج", num(products.length))} crumbs={crumbs} />}
        {otherCategories.length > 0 && <CollectionTabs slug={store.slug} current={category.slug} categories={[category, ...otherCategories]} />}
        {products.length > 1 && (
          <div className="mb-8 flex">
            <TextLink href={buildStoreUrl(store.slug, `/products?category=${encodeURIComponent(category.slug)}`)}>{st("فلترة وترتيب")}</TextLink>
          </div>
        )}
        {products.length === 0 ? (
          <Empty
            icon={<NibIcon />}
            title={st("القسم ده فاضي دلوقتي")}
            description={st("لسه مفيش منتجات هنا. شوف باقي الأقسام.")}
            action={
              <Link href={buildStoreUrl(store.slug, "/products")} className={btn()}>
                {st("كل المنتجات")}
              </Link>
            }
          />
        ) : (
          <ProductGrid products={products} storeSlug={store.slug} priorityCount={4} />
        )}
      </Wrap>
    </div>
  );
}
