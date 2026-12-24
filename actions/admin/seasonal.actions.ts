"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/actions/admin/admin-guard.actions";
import { prisma } from "@/lib/prisma";

const schema = z.object({ christmas: z.boolean() });

/** Turns the Christmas snow on or off everywhere (landing hero + merchant dashboard). */
export async function SetChristmasAction(input: unknown): Promise<{ ok: true; christmas: boolean } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "بيانات غير صحيحة" };

  const row = await prisma.seasonalSettings.upsert({
    where: { id: "default" },
    create: { id: "default", christmas: parsed.data.christmas, updatedById: admin.id },
    update: { christmas: parsed.data.christmas, updatedById: admin.id },
    select: { christmas: true },
  });
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { ok: true, christmas: row.christmas };
}
