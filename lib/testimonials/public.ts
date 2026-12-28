import { prisma } from "@/lib/prisma";
import { resizeImage } from "@/lib/media/resize";

/** What the landing renders for one merchant review. */
export type TestimonialCard = {
  id: string;
  name: string;
  storeName: string;
  storeUrl: string | null;
  quote: string;
  photoUrl: string | null;
};

/** Published reviews in the admin's order. Never throws — the landing must render without them. */
export async function getPublishedTestimonials(): Promise<TestimonialCard[]> {
  try {
    const rows = await prisma.landingTestimonial.findMany({
      where: { published: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 24,
      select: { id: true, name: true, storeName: true, storeUrl: true, quote: true, photoUrl: true },
    });
    return rows.map((row) => ({ ...row, photoUrl: row.photoUrl ? resizeImage(row.photoUrl, 160) : null }));
  } catch (error) {
    console.error("[testimonials] failed to load", error);
    return [];
  }
}
