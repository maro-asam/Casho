import { Store, BookOpen } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Unavailable } from "@/components/saas-page";
import { prisma } from "@/lib/prisma";
import DashboardSectionHeader from "../../_components/main/DashboardSectionHeader";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

const MerchantBlogRoute = async () => {
  await loadDashboardLocale();
  const userId = await requireUserId();

  const store = await prisma.store.findFirst({
    where: { userId },
    select: { id: true, name: true },
  });

  if (!store) {
    return (
      <section className="apple-card" dir={tdir()}>
        <Unavailable icon={Store} title={tr("لم يتم العثور على متجر")} />
      </section>
    );
  }

  const posts = await prisma.blogPost.findMany({
    where: {
      status: "PUBLISHED",
    },
    include: {
      category: true,
    },
    orderBy: {
      publishedAt: "desc",
    },
  });

  return (
    <div className="space-y-6" dir={tdir()}>
      <DashboardSectionHeader title={tr("المقالات والنصائح")} description={tr("مقالات تساعدك تنجح في البيع وتكبر متجرك بثقة")} />

      {posts.length === 0 ? (
        <section className="apple-card">
          <Unavailable icon={BookOpen} title={tr("لا توجد مقالات منشورة حالياً")} />
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => (
            <li key={post.id} className="apple-card group relative flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                <Image src={post.coverImage || "/login.jpg"} alt="" fill sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-5">
                <p className="text-[13px] font-semibold text-primary">{post.category?.name || tr("عام")}</p>
                <h2 className="text-[17px] leading-6 font-semibold">
                  <Link
                    href={`https://${process.env.ROOT_DOMAIN || "casho.store"}/blog/${post.slug}`}
                    target="_blank"
                    className="after:absolute after:inset-0 after:content-[''] group-hover:text-primary focus-visible:outline-none"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="line-clamp-3 text-[15px] leading-[22px] text-muted-foreground">
                  {post.excerpt || tr("اقرأ المقال لمعرفة تفاصيل أكثر تساعدك في تطوير متجرك.")}
                </p>
                <p className="mt-auto pt-2 text-[13px] text-muted-foreground tabular-nums">
                  {tr("{0} دقائق", post.readTime || 5)} · {tr("{0} مشاهدة", post.views)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MerchantBlogRoute;
