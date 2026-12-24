import { prisma } from "@/lib/prisma";

export type SeasonalSettings = { christmas: boolean };

export const DEFAULT_SEASONAL: SeasonalSettings = { christmas: true };

/**
 * Casho-wide seasonal switches (singleton row; defaults until an admin saves
 * them at /admin). Never throws: decoration must not break a page.
 */
export async function getSeasonalSettings(): Promise<SeasonalSettings> {
  try {
    const row = await prisma.seasonalSettings.findUnique({ where: { id: "default" }, select: { christmas: true } });
    return row ?? DEFAULT_SEASONAL;
  } catch (error) {
    console.error("[seasonal] settings unreadable, decorations off", error);
    return { christmas: false };
  }
}
