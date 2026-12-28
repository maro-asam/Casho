"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/actions/admin/admin-guard.actions";
import { fieldErrors, testimonialSchema } from "@/lib/testimonials/validation";

// Merchants' reviews on the landing page (/admin/testimonials). Every action
// checks the admin, re-validates its input and refreshes the cached landing page.

export type TestimonialResult = { success: boolean; message: string; fieldErrors?: Record<string, string> };

const idSchema = z.string().uuid();
const MISSING = "الرأي مش موجود";

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/testimonials");
}

/** Creates (id = null, added at the end) or updates one review. */
export async function saveTestimonialAction(id: string | null, input: unknown): Promise<TestimonialResult> {
  await requireAdmin();
  if (id !== null && !idSchema.safeParse(id).success) return { success: false, message: MISSING };

  const parsed = testimonialSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "راجع البيانات", fieldErrors: fieldErrors(parsed.error) };
  const data = parsed.data;

  if (id === null) {
    const last = await prisma.landingTestimonial.aggregate({ _max: { sortOrder: true } });
    await prisma.landingTestimonial.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  } else {
    const updated = await prisma.landingTestimonial.updateMany({ where: { id }, data });
    if (updated.count === 0) return { success: false, message: MISSING };
  }

  refresh();
  return { success: true, message: id === null ? `اتضاف رأي «${data.name}»` : `اتحفظ رأي «${data.name}»` };
}

export async function setTestimonialPublishedAction(id: string, published: boolean): Promise<TestimonialResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return { success: false, message: MISSING };
  const updated = await prisma.landingTestimonial.updateMany({ where: { id }, data: { published: published === true } });
  if (updated.count === 0) return { success: false, message: MISSING };
  refresh();
  return { success: true, message: published ? "ظاهر في الصفحة الرئيسية" : "اتخفى من الصفحة الرئيسية" };
}

/** Moves one review a step up or down; the list is renumbered 0…n. */
export async function moveTestimonialAction(id: string, direction: "up" | "down"): Promise<TestimonialResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return { success: false, message: MISSING };

  const rows = await prisma.landingTestimonial.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const from = rows.findIndex((r) => r.id === id);
  if (from === -1) return { success: false, message: MISSING };
  const to = direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= rows.length) return { success: true, message: "" };

  const ids = rows.map((r) => r.id);
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await prisma.$transaction(ids.map((rowId, index) => prisma.landingTestimonial.update({ where: { id: rowId }, data: { sortOrder: index } })));

  refresh();
  return { success: true, message: "" };
}

export async function deleteTestimonialAction(id: string): Promise<TestimonialResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return { success: false, message: MISSING };
  const deleted = await prisma.landingTestimonial.deleteMany({ where: { id } });
  if (deleted.count === 0) return { success: false, message: MISSING };
  refresh();
  return { success: true, message: "اتمسح الرأي" };
}
