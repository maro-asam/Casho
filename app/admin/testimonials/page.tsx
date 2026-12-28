import type { Metadata } from "next";
import { ExternalLink, Plus, Quote } from "lucide-react";

import { requireAdminPage } from "@/lib/admin/page-guard";
import { ListCard, PageHeader, Unavailable } from "@/components/saas-page";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { resizeImage } from "@/lib/media/resize";
import { TestimonialFormDialog } from "./_components/testimonial-form-dialog";
import { TestimonialRow, type TestimonialAdminRow } from "./_components/testimonial-row";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("آراء التجار") };
}

export default async function AdminTestimonialsPage() {
  await requireAdminPage();
  const rows = await prisma.landingTestimonial.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true, storeName: true, storeUrl: true, quote: true, photoUrl: true, published: true },
  });

  const items: TestimonialAdminRow[] = rows.map((row) => ({
    ...row,
    storeUrl: row.storeUrl ?? "",
    photoUrl: row.photoUrl ? resizeImage(row.photoUrl, 160) : "",
  }));
  const visible = items.filter((t) => t.published).length;

  const addButton = (
    <TestimonialFormDialog
      trigger={
        <Button size="sm">
          <Plus className="size-4" />
          {tr("رأي جديد")}
        </Button>
      }
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr("آراء التجار")}
        description={
          items.length
            ? tr("{0} من {1} ظاهرين في «آراء التجار» في الصفحة الرئيسية. الترتيب هنا هو ترتيبهم هناك.", visible, items.length)
            : tr("كلام تجار حقيقيين عن كاشو بيظهر في الصفحة الرئيسية. السكشن بيستخبى لوحده لو مفيش ولا رأي ظاهر.")
        }
        actions={
          <>
            {visible > 0 && (
              <Button size="sm" variant="outline" asChild>
                <a href="/#testimonials" target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-4" />
                  {tr("شوف السكشن")}
                </a>
              </Button>
            )}
            {addButton}
          </>
        }
      />

      <ListCard>
        {items.length === 0 ? (
          <Unavailable
            icon={Quote}
            title={tr("مفيش آراء لسه")}
            description={tr("اسأل تجارك عن رأيهم في كاشو، وخد موافقتهم، وحط كلامهم هنا زي ما قالوه.")}
            action={addButton}
          />
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item, i) => (
              <TestimonialRow key={`${item.id}:${item.published}`} item={item} first={i === 0} last={i === items.length - 1} />
            ))}
          </ul>
        )}
      </ListCard>
    </div>
  );
}
