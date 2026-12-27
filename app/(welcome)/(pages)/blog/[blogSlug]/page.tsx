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
import { jsonLd as safeJsonLd } from "@/lib/seo/store-seo";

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

  const appUrl = process.env.APP_URL || "https://casho.store";
  const postUrl = `${appUrl}/blog/${blogSlug}`;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || "";
  const image = post.coverImage || `${appUrl}/og-image.png`;

  return {
    title,
    description,
    keywords: post.seoKeywords,
    openGraph: {
      title,
      description,
      url: postUrl,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      authors: [post.authorName],
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    alternates: {
      canonical: postUrl,
    },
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

  await prisma.blogPost.update({
    where: { id: post.id },
    data: { views: { increment: 1 } },
  });

  const relatedPosts = await prisma.blogPost.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: post.id },
      categoryId: post.categoryId ?? undefined,
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });

  const appUrl = process.env.APP_URL || "https://casho.store";
  const postUrl = `${appUrl}/blog/${post.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.seoDescription || post.excerpt || "",
    image: post.coverImage || `${appUrl}/og-image.png`,
    datePublished: (post.publishedAt || post.createdAt).toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: post.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "كاشو",
      logo: {
        "@type": "ImageObject",
        url: `${appUrl}/logo.svg`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": postUrl,
    },
    keywords: post.seoKeywords.join(", "),
    inLanguage: "ar",
    url: postUrl,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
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
          <span className="al-eyebrow inline-flex items-center gap-2">
            <BookOpen className="size-4" />
            {post.category?.name || "عام"}
          </span>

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
              h1: ({ children }) => (
                <h1 className="mb-6 text-4xl font-bold leading-tight text-(--al-text)">
                  {children}
                </h1>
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
                  target="_blank"
                  rel="noopener noreferrer"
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
