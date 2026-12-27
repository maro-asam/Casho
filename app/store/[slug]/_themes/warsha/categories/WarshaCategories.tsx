import Image from "next/image";
import Link from "next/link";
import { Package, LayoutGrid } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { CategoriesIndexViewProps, CategoryViewProps } from "../../types";
import { CollectionTabs } from "../listing/WarshaListing";
import { ProductGrid } from "../product/ProductCard";
import { CategoryArt, Empty, PageHead, TextLink, Wrap, btn, delay, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

export function WarshaCategoriesIndex({ store, categories }: CategoriesIndexViewProps) {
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
        <ul className="ws-catgrid">
          {categories.map((c, i) => (
            <li key={c.id} className="ws-reveal min-w-0" style={delay(Math.min(i, 5))}>
              <Link href={buildStoreUrl(store.slug, `/categories/${c.slug}`)} className="ws-cattile group">
                <span className="ws-cattile-media">
                  <CategoryArt name={c.name} image={c.image} priority={i < 6} sizes="(max-width: 768px) 50vw, 25vw" className="ws-zoom" />
                </span>
                <span className="ws-h4 mt-3 block truncate">{c.name}</span>
                <span className="mt-1 block text-xs text-(--ws-ink-2)">{st("{0} قطعة", num(c.productCount))}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Wrap>
  );
}

export function WarshaCategory({ store, category, products, otherCategories }: CategoryViewProps) {
  const crumbs = [
    { label: st("الرئيسية"), href: buildStoreUrl(store.slug) },
    { label: st("الأقسام"), href: buildStoreUrl(store.slug, "/categories") },
    { label: category.name },
  ];
  return (
    <div className="pb-20">
      {category.image ? (
        <section className="ws-cathero" data-tone="ink">
          <Image src={category.image} alt="" fill priority sizes="100vw" className="object-cover" />
          <span aria-hidden className="ws-shade" />
          <div className="ws-wrap ws-cathero-copy">
            <h1 className="ws-display ws-rise text-balance">{category.name}</h1>
            <p className="ws-rise mt-3 text-sm opacity-85">{st("{0} قطعة", num(products.length))}</p>
          </div>
        </section>
      ) : null}
      <Wrap>
        {category.image ? (
          <div className="pt-6" />
        ) : (
          <PageHead title={category.name} note={st("{0} قطعة", num(products.length))} crumbs={crumbs} band />
        )}
        {otherCategories.length > 0 && <CollectionTabs slug={store.slug} current={category.slug} categories={[category, ...otherCategories]} />}
        {products.length > 1 && (
          <div className="mb-8 flex justify-center">
            <TextLink href={buildStoreUrl(store.slug, `/products?category=${encodeURIComponent(category.slug)}`)}>{st("فلترة وترتيب")}</TextLink>
          </div>
        )}
        {products.length === 0 ? (
          <Empty
            icon={<Package />}
            title={st("القسم ده فاضي دلوقتي")}
            description={st("لسه مفيش قطع هنا. شوف باقي الأقسام.")}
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
