import Link from "next/link";
import { LayoutGrid, ShoppingBag } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoriesIndexViewProps, CategoryViewProps } from "../../types";
import { CollectionTabs } from "../listing/NesmaListing";
import { ProductGrid } from "../product/ProductCard";
import ArtShape from "../sections/ArtShape";
import { CategoryCard } from "../sections/Categories";
import { Crumbs, Empty, PageHead, TextLink, Wave, Wrap, btn, delay, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

export function NesmaCategoriesIndex({ store, categories }: CategoriesIndexViewProps) {
  return (
    <Wrap className="pb-20">
      <PageHead
        title={st("الأقسام")}
        note={categories.length > 0 ? st("{0} قسم", num(categories.length)) : undefined}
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
        <ArtShape className="ns-cats" data-n={Math.min(categories.length, 4)} data-many={categories.length > 4 ? "" : undefined}>
          <ul>
            {categories.map((c, i) => (
              <li key={c.id} className="ns-reveal min-w-0" style={delay(Math.min(i, 5))}>
                <CategoryCard category={c} storeSlug={store.slug} eager={i < 4} />
              </li>
            ))}
          </ul>
        </ArtShape>
      )}
    </Wrap>
  );
}

export function NesmaCategory({ store, category, products, otherCategories }: CategoryViewProps) {
  const crumbs = [
    { label: st("الرئيسية"), href: buildStoreUrl(store.slug) },
    { label: st("الأقسام"), href: buildStoreUrl(store.slug, "/categories") },
    { label: category.name },
  ];
  return (
    <div className="pb-20">
      <Wrap>
        {category.image ? (
          // The category's own picture whole beside its name — never cropped or written over.
          <header className="ns-cathead">
            <Crumbs items={crumbs} className="ns-pagehead-crumbs" />
            <div className="ns-cathead-grid">
              <div className="ns-cathead-copy">
                <h1 className="ns-h1 ns-rise text-balance">{category.name}</h1>
                <Wave className="ns-head-wave ns-rise" style={delay(1)} />
                <p className="ns-note ns-rise" style={delay(1)}>
                  {st("{0} منتج", num(products.length))}
                </p>
              </div>
              <div className="ns-cathead-art ns-rise" style={delay(1)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- the whole picture at its own shape */}
                <img src={category.image} alt="" width={1200} height={600} decoding="async" fetchPriority="high" className="ns-cathead-img" />
              </div>
            </div>
          </header>
        ) : (
          <PageHead title={category.name} note={st("{0} منتج", num(products.length))} crumbs={crumbs} />
        )}
        {otherCategories.length > 0 && <CollectionTabs slug={store.slug} current={category.slug} categories={[category, ...otherCategories]} />}
        {products.length > 1 && (
          <div className="mb-6 flex justify-end">
            <TextLink href={buildStoreUrl(store.slug, `/products?category=${encodeURIComponent(category.slug)}`)}>{st("فلترة وترتيب")}</TextLink>
          </div>
        )}
        {products.length === 0 ? (
          <Empty
            icon={<ShoppingBag />}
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
