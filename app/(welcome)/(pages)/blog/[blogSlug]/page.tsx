import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Eye,
  BookOpen,
  ChevronLeft,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ShareButtons } from "../_components/share-buttons";
import type { Metadata } from "next";
import { absoluteUrl, jsonLd, metaText } from "@/lib/seo/store-seo";
import { ORG_ID, SITE_URL, breadcrumbNode, graph, isInternalHref, organizationNode, sitePageMetadata } from "@/lib/seo/site";

type BlogDetailsRouteProps = {
  params: Promise<{
    blogSlug: string;
  }>;
};

export async function generateStaticParams() {
  const posts = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true },
  });
  return posts.map((post) => ({ blogSlug: post.slug }));
}

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: BlogDetailsRouteProps): Promise<Metadata> {
  const { blogSlug } = await params;

  const post = await prisma.blogPost.findUnique({
    where: { slug: blogSlug, status: "PUBLISHED" },
    select: {
      title: true,
      excerpt: true,
      coverImage: true,
      seoTitle: true,
      seoDescription: true,
      seoKeywords: true,
      publishedAt: true,
      authorName: true,
    },
  });

  if (!post) return {};

  const base = sitePageMetadata({
    title: post.seoTitle || post.title,
    description: metaText(post.seoDescription || post.excerpt),
    path: `/blog/${blogSlug}`,
    image: post.coverImage || undefined,
    type: "article",
    keywords: post.seoKeywords,
  });
  return {
    ...base,
    openGraph: { ...base.openGraph, type: "article", publishedTime: post.publishedAt?.toISOString(), authors: [post.authorName] },
  };
}

const BlogDetailsRoute = async ({ params }: BlogDetailsRouteProps) => {
  const { blogSlug } = await params;

  const post = await prisma.blogPost.findUnique({
    where: {
      slug: blogSlug,
      status: "PUBLISHED",
    },
    include: {
      category: true,
    },
  });

  if (!post) {
    return notFound();
  }

  // Raw on purpose: an update() would also move `updatedAt` (@updatedAt), and the
  // article's dateModified and the sitemap would claim an edit on every rebuild.
  await prisma.$executeRaw`UPDATE "BlogPost" SET "views" = "views" + 1 WHERE "id" = ${post.id}`;

  // The next three in the same category, going round: "the newest three" would
  // link every article to the same ones and leave the older ones with no links.
  const siblings = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED", categoryId: post.categoryId ?? undefined },
    orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
    select: { id: true, slug: true, title: true, excerpt: true, coverImage: true },
  });
  const at = siblings.findIndex((s) => s.id === post.id);
  const relatedPosts = [...siblings.slice(at + 1), ...siblings.slice(0, Math.max(at, 0))].slice(0, 3);

  const postUrl = `${SITE_URL}/blog/${post.slug}`;

  const structured = graph(
    {
      "@type": "BlogPosting",
      headline: post.title,
      description: metaText(post.seoDescription || post.excerpt),
      image: absoluteUrl(post.coverImage || "/og-home.jpg", SITE_URL),
      datePublished: (post.publishedAt || post.createdAt).toISOString(),
      dateModified: post.updatedAt.toISOString(),
      // The default author is the team, not a person.
      author:
        post.authorName === "Casho Team"
          ? { "@type": "Organization", "@id": ORG_ID, name: "فريق كاشو", url: `${SITE_URL}/about` }
          : { "@type": "Person", name: post.authorName },
      publisher: { "@id": ORG_ID },
      mainEntityOfPage: { "@type": "WebPage", "@id": postUrl },
      ...(post.category && { articleSection: post.category.name }),
      ...(post.seoKeywords.length && { keywords: post.seoKeywords.join(", ") }),
      inLanguage: "ar",
      url: postUrl,
    },
    organizationNode,
    breadcrumbNode([
      { name: "المدونة", path: "/blog" },
      { name: post.title, path: `/blog/${post.slug}` },
    ]),
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structured) }}
      />
      <main className="py-10 md:py-14 lg:py-20">
        <div className="wrapper">
          {/* Breadcrumb */}
          <div className="mb-8 flex flex-wrap items-center gap-2 text-[15px] text-(--al-muted)">
            <Link href="/" className="hover:text-(--al-link)">
              الرئيسية
            </Link>
            <ChevronLeft className="size-4" />
            <Link href="/blog" className="hover:text-(--al-link)">
              المدونة
            </Link>
            <ChevronLeft className="size-4" />
            <span className="line-clamp-1 text-(--al-text)">{post.title}</span>
          </div>
        </div>

        {/* Header */}
        <div className="mx-auto px-4 text-center">
          {post.category ? (
            <Link href={`/blog?category=${encodeURIComponent(post.category.slug)}`} className="al-eyebrow inline-flex items-center gap-2 hover:underline">
              <BookOpen className="size-4" />
              {post.category.name}
            </Link>
          ) : (
            <span className="al-eyebrow inline-flex items-center gap-2">
              <BookOpen className="size-4" />
              عام
            </span>
          )}

          <h1 className="al-page-title">
            {post.title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-[15px] text-(--al-muted)">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="size-4" />
              {new Date(post.publishedAt || post.createdAt).toLocaleDateString(
                "ar-EG",
              )}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock3 className="size-4" />
              {post.readTime || 5} دقائق قراءة
            </span>
            <span className="inline-flex items-center gap-2">
              <Eye className="size-4" />
              {post.views + 1} مشاهدة
            </span>
          </div>
        </div>

        {/* Cover */}
        <div className="mx-auto mt-10 max-w-5xl px-4">
          <div className="relative h-65 overflow-hidden rounded-(--al-r-lg) md:h-120">
            {post.coverImage ? (
              <Image
                src={post.coverImage}
                alt={post.title}
                fill
                priority
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-(--al-tile)">
                <BookOpen className="size-24 text-(--al-faint)" />
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <article dir="rtl" className="mx-auto mt-12  px-4 text-right">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              // The page's h1 is the article's title.
              h1: ({ children }) => (
                <h2 className="mb-6 mt-12 text-4xl font-bold leading-tight text-(--al-text)">
                  {children}
                </h2>
              ),
              h2: ({ children }) => (
                <h2 className="mb-4 mt-12 text-2xl font-bold leading-snug text-(--al-text) md:text-3xl">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="mb-3 mt-8 text-xl font-semibold leading-snug text-(--al-text) md:text-2xl">
                  {children}
                </h3>
              ),
              p: ({ children }) => (
                <p className="mb-5 text-[17px] leading-8 text-(--al-muted)">
                  {children}
                </p>
              ),
              ul: ({ children }) => (
                <ul className="mb-6 list-disc space-y-2 pr-6 text-[17px] leading-8 text-(--al-muted)">
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol className="mb-6 list-decimal space-y-2 pr-6 text-[17px] leading-8 text-(--al-muted)">
                  {children}
                </ol>
              ),
              li: ({ children }) => <li className="pr-1">{children}</li>,
              blockquote: ({ children }) => (
                <blockquote className="my-6 rounded-(--al-r-sm) border-s-4 border-(--al-tint) bg-(--al-tile) px-5 py-4 text-[17px] leading-8 text-(--al-text)">
                  {children}
                </blockquote>
              ),
              strong: ({ children }) => (
                <strong className="font-bold text-(--al-text)">
                  {children}
                </strong>
              ),
              a: ({ href, children }) => (
                <a
                  href={href}
                  {...(isInternalHref(href) ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  className="font-semibold text-(--al-link) underline underline-offset-4"
                >
                  {children}
                </a>
              ),
              hr: () => <hr className="my-10 border-(--al-hair)" />,
              code: ({ children }) => (
                <code className="rounded-[6px] bg-(--al-tile) px-2 py-1 text-[15px] text-(--al-text)">
                  {children}
                </code>
              ),
              pre: ({ children }) => (
                <pre className="my-6 overflow-x-auto rounded-(--al-r-md) bg-[#1d1d1f] p-5 text-left text-[15px] leading-7 text-white">
                  {children}
                </pre>
              ),
              table: ({ children }) => (
                <div className="my-6 overflow-x-auto rounded-(--al-r-sm) border border-(--al-hair)">
                  <table className="w-full text-[15px]">{children}</table>
                </div>
              ),
              thead: ({ children }) => (
                <thead className="bg-(--al-tile)">{children}</thead>
              ),
              th: ({ children }) => (
                <th className="px-4 py-3 text-right font-semibold text-(--al-text)">
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className="border-t px-4 py-3 text-(--al-muted)">
                  {children}
                </td>
              ),
            }}
          >
            {post.content}
          </ReactMarkdown>

          {/* Share Buttons */}
          <div className="mt-10 border-t pt-8">
            <ShareButtons title={post.title} url={postUrl} />
          </div>
        </article>

        <div className="wrapper">
          {/* CTA */}
          <div className="mt-14 al-tile p-8 text-center">
            <h3 className="text-2xl font-semibold text-(--al-text)">
              جاهز تبدأ متجرك؟
            </h3>
            <p className="mt-3 text-(--al-muted)">
              طبّق الأفكار اللي قرأتها وابدأ البيع أونلاين بشكل احترافي.
            </p>
            <Link
              href="/register"
              className="mt-6 al-btn al-btn-filled"
            >
              ابدأ الآن
              <ArrowLeft className="size-4" />
            </Link>
            <p className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]">
              <Link href="/online-store" className="al-link">إنشاء متجر إلكتروني</Link>
              <Link href="/pos-system" className="al-link">سيستم كاشير للمحلات</Link>
              <Link href="/pricing" className="al-link">أسعار كاشو</Link>
            </p>
          </div>

          {/* Related */}
          {relatedPosts.length > 0 && (
            <section className="mt-16">
              <h2 className="al-page-h2">
                مقالات قد تهمك
              </h2>

              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {relatedPosts.map((item) => (
                  <Link
                    key={item.id}
                    href={`/blog/${item.slug}`}
                    className="group overflow-hidden al-tile"
                  >
                    <div className="relative h-44 overflow-hidden">
                      {item.coverImage ? (
                        <Image
                          src={item.coverImage}
                          alt={item.title}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-(--al-tile)">
                          <BookOpen className="size-10 text-(--al-faint)" />
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <h3 className="line-clamp-2 font-semibold transition group-hover:text-(--al-link)">
                        {item.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-[15px] text-(--al-muted)">
                        {item.excerpt ||
                          "اقرأ المقال لمعرفة تفاصيل أكثر تساعدك في تنمية متجرك."}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
};

export default BlogDetailsRoute;
