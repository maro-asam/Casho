import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { breadcrumbNode, graph, sitePageMetadata } from "@/lib/seo/site";
import { jsonLd } from "@/lib/seo/store-seo";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import {
  ArrowLeft,
  BookOpen,
  Clock3,
  TrendingUp,
  FolderOpen,
} from "lucide-react";
import { BlogFilters } from "./_components/blog-filters";
import { BlogPagination } from "./_components/blog-pagination";

const POSTS_PER_PAGE = 9;

type BlogRouteProps = {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
};

/** One address per list: a category and each page of it are their own pages; a search never is. */
function listPath(category: string | undefined, page: number) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/blog${qs ? `?${qs}` : ""}`;
}

const readPage = (value?: string) => Math.max(1, parseInt(value ?? "1", 10) || 1);

export async function generateMetadata({ searchParams }: BlogRouteProps): Promise<Metadata> {
  const { q, category: slug, page: pageParam } = await searchParams;
  const page = readPage(pageParam);
  const category = slug ? await prisma.blogCategory.findUnique({ where: { slug }, select: { name: true, slug: true } }) : null;
  const suffix = page > 1 ? ` (صفحة ${page})` : "";

  const base = sitePageMetadata({
    title: category
      ? `${category.name}: مقالات للتجار${suffix} | مدونة كاشو`
      : `مدونة كاشو: دليلك للبيع أونلاين في مصر${suffix}`,
    description: category
      ? `مقالات «${category.name}» من مدونة كاشو: خطوات عملية ونصائح لأصحاب المتاجر الإلكترونية والمحلات في مصر${suffix}.`
      : `مقالات عملية عن إنشاء متجر إلكتروني، التسويق، الشحن، الدفع، وإدارة الطلبات للتجار في مصر، من فريق كاشو${suffix}.`,
    path: listPath(category?.slug, page),
  });
  // A page past the end is "not found", but it streams with a 200, so say noindex here too.
  const pastEnd =
    page > 1 &&
    (page - 1) * POSTS_PER_PAGE >=
      (await prisma.blogPost.count({ where: { status: "PUBLISHED", ...(category ? { category: { slug: category.slug } } : {}) } }));
  // Search results and unknown categories: endless near-copies of the list.
  return q || pastEnd || (slug && !category) ? { ...base, alternates: undefined, robots: { index: false, follow: true } } : base;
}

const BlogRoute = async ({ searchParams }: BlogRouteProps) => {
  const { q, category, page: pageParam } = await searchParams;

  const page = readPage(pageParam);
  const hasFilters = !!(q || category);
  const isFirstPage = page === 1;

  // Shared where clause for filters
  const filterWhere = {
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { excerpt: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(category ? { category: { slug: category } } : {}),
  };

  // Featured post — only page 1, no filters
  const featuredPost =
    !hasFilters && isFirstPage
      ? await prisma.blogPost.findFirst({
          where: { status: "PUBLISHED", featured: true },
          include: { category: true },
          orderBy: { publishedAt: "desc" },
        })
      : null;

  // Regular posts where clause: exclude featured on page 1
  const regularWhere = {
    status: "PUBLISHED" as const,
    ...(featuredPost ? { id: { not: featuredPost.id } } : {}),
    ...filterWhere,
  };

  const [regularPosts, totalCount, categories] = await Promise.all([
    prisma.blogPost.findMany({
      where: regularWhere,
      include: { category: true },
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      skip: (page - 1) * POSTS_PER_PAGE,
      take: POSTS_PER_PAGE,
    }),
    prisma.blogPost.count({ where: regularWhere }),
    prisma.blogCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  const totalPages = Math.ceil(totalCount / POSTS_PER_PAGE);
  // Past the last page: a real 404, not an empty list that answers 200.
  if (page > 1 && page > totalPages) notFound();
  const activeCategory = categories.find((c) => c.slug === category);
  const isEmpty = !featuredPost && regularPosts.length === 0;

  return (
    <main className="py-10 md:py-14 lg:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            graph(
              breadcrumbNode([
                { name: "المدونة", path: "/blog" },
                ...(activeCategory ? [{ name: activeCategory.name, path: listPath(activeCategory.slug, 1) }] : []),
              ]),
            ),
          ),
        }}
      />
      <div className="wrapper">
        {/* Hero */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="al-eyebrow inline-flex items-center gap-2">
            <BookOpen className="size-4" />
            المدونة
          </span>

          <h1 className="al-page-title">
            {activeCategory ? activeCategory.name : "مقالات تساعدك تنجح في البيع"}
            <span className="al-gradient-text block pb-[0.06em]">
              {activeCategory ? "مقالات ونصايح للتجار" : "وتكبر متجرك بثقة"}
            </span>
          </h1>

          <p className="mt-5 text-base leading-8 text-(--al-muted) md:text-lg">
            نصائح عملية، تسويق، إدارة الطلبات، وأفكار تساعدك تزود مبيعاتك.
          </p>
        </div>

        {/* Filters */}
        <Suspense>
          <BlogFilters
            categories={categories}
            activeCategory={category}
            searchQuery={q}
          />
        </Suspense>

        {/* Featured Post — page 1 only */}
        {featuredPost && (
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="group mt-14 block overflow-hidden al-tile"
          >
            <div className="grid md:grid-cols-2">
              <div className="relative h-64 md:h-auto">
                {featuredPost.coverImage ? (
                  <Image
                    src={featuredPost.coverImage}
                    alt={featuredPost.title}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-64 items-center justify-center bg-(--al-tile)">
                    <BookOpen className="size-20 text-(--al-faint)" />
                  </div>
                )}
                <div className="absolute right-4 top-4 rounded-full bg-(--al-tint) px-3 py-1 text-[13px] font-semibold text-white">
                  مقال مميز ✦
                </div>
              </div>

              <div className="flex flex-col justify-center p-8">
                <span className="text-[15px] font-medium text-(--al-link)">
                  {featuredPost.category?.name || "عام"}
                </span>

                <h2 className="mt-3 text-2xl font-bold leading-snug text-(--al-text) transition group-hover:text-(--al-link) md:text-3xl">
                  {featuredPost.title}
                </h2>

                <p className="mt-4 line-clamp-3 text-base leading-8 text-(--al-muted)">
                  {featuredPost.excerpt}
                </p>

                <div className="mt-6 flex items-center gap-4 text-[15px] text-(--al-muted)">
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="size-3.5" />
                    {featuredPost.readTime || 5} دقائق
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <TrendingUp className="size-3.5" />
                    {featuredPost.views} مشاهدة
                  </span>
                </div>

                <div className="mt-5 inline-flex items-center gap-2 text-[15px] font-semibold text-(--al-link)">
                  اقرأ المقال
                  <ArrowLeft className="size-4" />
                </div>
              </div>
            </div>
          </Link>
        )}

        {/* Posts Grid */}
        {isEmpty ? (
          <div className="mt-14 al-tile p-10 text-center text-(--al-muted)">
            {q
              ? `لا توجد مقالات تطابق "${q}"`
              : "لا توجد مقالات منشورة حالياً"}
          </div>
        ) : regularPosts.length > 0 ? (
          <div
            className={`grid gap-6 md:grid-cols-2 xl:grid-cols-3 ${featuredPost ? "mt-10" : "mt-14"}`}
          >
            {regularPosts.map((post) => (
              <article
                key={post.id}
                className="group overflow-hidden al-tile"
              >
                <Link href={`/blog/${post.slug}`}>
                  <div className="relative h-56 overflow-hidden">
                    {post.coverImage ? (
                      <Image
                        src={post.coverImage}
                        alt={post.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-(--al-tile)">
                        <BookOpen className="size-12 text-(--al-faint)" />
                      </div>
                    )}
                    <div className="absolute right-4 top-4 rounded-full bg-(--al-bg)/90 px-3 py-1 text-[13px] font-medium text-(--al-link) backdrop-blur">
                      {post.category?.name || "عام"}
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="mb-3 flex items-center gap-4 text-[13px] text-(--al-muted)">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="size-3.5" />
                        {post.readTime || 5} دقائق
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <TrendingUp className="size-3.5" />
                        {post.views} مشاهدة
                      </span>
                    </div>

                    <h2 className="text-lg font-semibold leading-8 text-(--al-text) transition group-hover:text-(--al-link)">
                      {post.title}
                    </h2>

                    <p className="mt-3 line-clamp-3 text-[15px] leading-7 text-(--al-muted)">
                      {post.excerpt ||
                        "اقرأ المقال لمعرفة تفاصيل أكثر تساعدك في تطوير متجرك."}
                    </p>

                    <div className="mt-5 inline-flex items-center gap-2 text-[15px] font-medium text-(--al-link)">
                      اقرأ المقال
                      <ArrowLeft className="size-4" />
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : null}

        {/* Pagination */}
        <BlogPagination
          currentPage={page}
          totalPages={totalPages}
          searchParams={{ q, category }}
        />

        {/* Counter */}
        {totalPages > 1 && (
          <p className="mt-4 text-center text-[15px] text-(--al-muted)">
            صفحة {page} من {totalPages} — {totalCount} مقال
          </p>
        )}

        {/* CTA */}
        <div className="mt-16 al-tile p-8 text-center">
          <FolderOpen className="mx-auto size-8 text-(--al-link)" />
          <h3 className="mt-4 text-2xl font-semibold">ابدأ متجرك الآن</h3>
          <p className="mt-3 text-(--al-muted)">
            طبّق النصائح دي مباشرة على متجرك وابدأ البيع بشكل احترافي.
          </p>
          <Link
            href="/register"
            className="mt-6 al-btn al-btn-filled"
          >
            ابدأ مجاناً
            <ArrowLeft className="size-4" />
          </Link>
        </div>
      </div>
    </main>
  );
};

export default BlogRoute;
