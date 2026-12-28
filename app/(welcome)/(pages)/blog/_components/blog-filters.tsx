"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useCallback } from "react";

type Category = {
  id: string;
  name: string;
  slug: string;
  color: string | null;
};

type BlogFiltersProps = {
  categories: Category[];
  activeCategory?: string;
  searchQuery?: string;
};

export function BlogFilters({
  categories,
  activeCategory,
  searchQuery,
}: BlogFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      params.delete("page"); // reset to page 1 on filter change
      router.push(`/blog?${params.toString()}`);
    },
    [router, searchParams],
  );

  const handleSearch = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateParams({ q: value || undefined });
    }, 350);
  };

  const categoryHref = (slug?: string) => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (slug) params.set("category", slug);
    const qs = params.toString();
    return `/blog${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <div className="mx-auto mt-10 max-w-xl">
        <div className="relative">
          <Search className="absolute start-4 top-1/2 size-4 -translate-y-1/2 text-(--al-muted)" />
          <input
            type="text"
            defaultValue={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="ابحث عن مقال..."
            className="al-field ps-11!"
          />
        </div>
      </div>

      {categories.length > 0 && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {/* Links, not buttons: each category is a page search engines can follow. */}
          <Link href={categoryHref()} aria-current={!activeCategory ? "page" : undefined} className="al-chip inline-flex items-center">
            الكل
          </Link>

          {categories.map((category) => (
            <Link
              key={category.id}
              href={categoryHref(category.slug)}
              aria-current={activeCategory === category.slug ? "page" : undefined}
              className="al-chip inline-flex items-center"
            >
              {category.name}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
