"use server";

import { z } from "zod";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { MustOwnStore } from "@/actions/auth/auth-helpers.actions";
import { mustWorkInStore } from "@/lib/store/store-guard";
import {
  getThemePreset,
  isPresetOpenTo,
  isStoreThemeId,
  isThemePresetId,
  mergeTokenOverrides,
  resolveStoreTheme,
  type StoreThemeId,
  type ThemePresetId,
} from "@/constants/store-themes";
import { ARABIC_FONTS } from "@/constants/arabic-fonts";
import { findThemeStyle } from "@/lib/studio/theme-styles";
import { ENGLISH_FONTS } from "@/constants/english-fonts";
import type { StoreNavbarVariant } from "@/constants/store-navbar";
import type { Appearance } from "@/lib/studio/appearance";
import { mutateAppearance, publishDraft, type AppearanceTarget } from "@/lib/studio/mutate";
import type {
  ThemeCustomization,
  ThemeTokens,
  ThemeLayout,
  ThemeSections,
  SectionKey,
  SectionContentMap,
  HomeBlock,
  HomeBlockKind,
  HomeSlot,
} from "@/types/store-theme.types";
import {
  MAX_HOME_BLOCKS,
  blockSlot,
  blockSlotsIn,
  carryBlocks,
  cleanHomeBlock,
  isBlockId,
  isBlockSlot,
  newBlockId,
  sanitizeHomeOrder,
  starterBlock,
} from "@/lib/home-blocks/blocks";
import { DEFAULT_SECTION_ORDER, isColorMode } from "@/types/store-theme.types";

type ActionResult = { success: boolean; message: string };

/**
 * Every action takes an optional `target`: "live" (default — dashboard
 * shortcuts keep working as before) or "draft" (the Studio, published later).
 */
type Target = { target?: AppearanceTarget };

async function guard(storeId: string) {
  const userId = await requireUserId();
  return MustOwnStore(storeId, userId);
}

const withConfig = (a: Appearance, config: Partial<ThemeCustomization>): Appearance => ({
  ...a,
  themeConfig: { ...a.themeConfig, ...config },
});

// ─── Theme preset ─────────────────────────────────────────────────────────────

/** Switching theme resets its look (colors, layout, sections) but keeps the
 *  merchant's own text, and their images and banners where they were. */
function applyPreset(a: Appearance, presetId: ThemePresetId): Appearance {
  const content = a.themeConfig.sectionContent;
  const previous = orderOf(a);
  const order = blockSlotsIn(previous, content?.blocks).length
    ? carryBlocks(previous, getThemePreset(presetId).sections.home.sectionOrder ?? DEFAULT_SECTION_ORDER, content?.blocks)
    : null;
  return {
    ...a,
    themeConfig: {
      presetId,
      ...(content ? { sectionContent: content } : {}),
      ...(order ? { sectionOverrides: { home: { sectionOrder: order } } } : {}),
    },
    // The flat columns override the preset when resolving, so they reset too.
    primaryColor: null,
    secondaryColor: null,
    navbarVariant: getThemePreset(presetId).layout.navbar,
  };
}

export async function SelectThemePresetAction({
  storeId,
  presetId,
  target,
}: { storeId: string; presetId: ThemePresetId } & Target): Promise<ActionResult> {
  try {
    const store = await guard(storeId);
    if (!isPresetOpenTo(presetId, store.slug)) return { success: false, message: "الثيم غير صالح" };
    await mutateAppearance(storeId, (a) => applyPreset(a, presetId), target);
    return { success: true, message: "تم تحديث ثيم المتجر بنجاح" };
  } catch (error) {
    console.error("SelectThemePresetAction:", error);
    return { success: false, message: "حصل خطأ أثناء تحديث الثيم" };
  }
}

export async function UpdateStoreThemeAction({
  storeId,
  themeId,
  target,
}: { storeId: string; themeId: StoreThemeId } & Target): Promise<ActionResult> {
  try {
    if (!storeId) return { success: false, message: "معرف المتجر غير موجود" };
    if (!isStoreThemeId(themeId) || !isThemePresetId(themeId)) return { success: false, message: "الثيم غير صالح" };
    const store = await guard(storeId);
    if (!isPresetOpenTo(themeId, store.slug)) return { success: false, message: "الثيم غير صالح" };
    // Through the theme config: it takes precedence over the legacy themeId column.
    await mutateAppearance(storeId, (a) => applyPreset(a, themeId), target);
    return { success: true, message: "تم تحديث الثيم بنجاح" };
  } catch (error) {
    console.error("UpdateStoreThemeAction Error:", error);
    return { success: false, message: "حصل خطأ أثناء تحديث الثيم" };
  }
}

export async function UpdateThemeAction({
  storeId,
  themeId,
  target,
}: { storeId: string; themeId: string } & Target): Promise<ActionResult> {
  if (!isThemePresetId(themeId)) return { success: false, message: "الثيم غير صالح" };
  return SelectThemePresetAction({ storeId, presetId: themeId, target });
}

// ─── Publish draft ────────────────────────────────────────────────────────────

export async function PublishThemeFromDraftAction({ storeId }: { storeId: string }): Promise<ActionResult> {
  try {
    await guard(storeId);
    const published = await publishDraft(storeId);
    return published
      ? { success: true, message: "المتجر اتحدّث بآخر تعديلاتك 🎉" }
      : { success: true, message: "مفيش تعديلات جديدة تتنشر" };
  } catch (error) {
    console.error("PublishThemeFromDraftAction:", error);
    return { success: false, message: "حصل خطأ أثناء النشر" };
  }
}

// ─── Token overrides (colors) ─────────────────────────────────────────────────

export async function UpdateThemeTokensAction({
  storeId,
  overrides,
  target,
}: { storeId: string; overrides: Partial<ThemeTokens> } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    await mutateAppearance(
      storeId,
      (a) => {
        // Page colors belong to the appearance the store shows first (see mergeTokenOverrides).
        const { colorScheme } = resolveStoreTheme(a.themeConfig.presetId, a.themeConfig, a.primaryColor, a.secondaryColor);
        return {
          ...a,
          themeConfig: mergeTokenOverrides(a.themeConfig, overrides, colorScheme),
          ...(overrides.primary ? { primaryColor: overrides.primary } : {}),
          ...(overrides.secondary ? { secondaryColor: overrides.secondary } : {}),
        };
      },
      target,
    );
    return { success: true, message: "تم حفظ الألوان بنجاح" };
  } catch (error) {
    console.error("UpdateThemeTokensAction:", error);
    return { success: false, message: "حصل خطأ أثناء حفظ الألوان" };
  }
}

/** Back to the theme's own colors. */
export async function ResetThemeColorsAction({ storeId, target }: { storeId: string } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    await mutateAppearance(
      storeId,
      (a) => {
        const themeConfig = { ...a.themeConfig };
        delete themeConfig.tokenOverrides;
        delete themeConfig.surfaceScheme;
        return { ...a, themeConfig, primaryColor: null, secondaryColor: null };
      },
      target,
    );
    return { success: true, message: "رجعنا ألوان الثيم الأصلية" };
  } catch (error) {
    console.error("ResetThemeColorsAction:", error);
    return { success: false, message: "حصل خطأ أثناء حفظ الألوان" };
  }
}

// ─── Ready-made styles ────────────────────────────────────────────────────────

/** One of the current theme's ready-made styles: brand colors + its font, in one step (one undo). */
export async function ApplyThemeStyleAction({ storeId, styleId, target }: { storeId: string; styleId: string } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    let found = true;
    await mutateAppearance(
      storeId,
      (a) => {
        const presetId = a.themeConfig.presetId;
        const style = isThemePresetId(presetId) ? findThemeStyle(presetId, styleId) : null;
        if (!style) {
          found = false;
          return a;
        }
        const { colorScheme } = resolveStoreTheme(presetId, a.themeConfig, a.primaryColor, a.secondaryColor);
        const merged = mergeTokenOverrides(a.themeConfig, { primary: style.primary, secondary: style.secondary, accent: style.accent }, colorScheme);
        const tokenOverrides = { ...(merged.tokenOverrides ?? {}) };
        // Text on the new colors is worked out again.
        delete tokenOverrides.primaryForeground;
        delete tokenOverrides.secondaryForeground;
        delete tokenOverrides.accentForeground;
        return {
          ...a,
          themeConfig: { ...merged, tokenOverrides },
          primaryColor: style.primary,
          secondaryColor: style.secondary,
          ...(a.storeLanguage === "ar" && style.font in ARABIC_FONTS ? { fontId: style.font } : {}),
        };
      },
      target,
    );
    if (!found) return { success: false, message: "الستايل ده مش موجود في الثيم ده" };
    return { success: true, message: "اتطبق الستايل" };
  } catch (error) {
    console.error("ApplyThemeStyleAction:", error);
    return { success: false, message: "حصل خطأ أثناء حفظ الستايل" };
  }
}

// ─── Colors (legacy flat fields) ─────────────────────────────────────────────

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "لون غير صالح");
const colorsSchema = z.object({ storeId: z.string().min(1), primaryColor: hex, secondaryColor: hex });

export async function UpdateStoreColorsAction(
  input: { storeId: string; primaryColor: string; secondaryColor: string } & Target,
): Promise<ActionResult> {
  try {
    const parsed = colorsSchema.safeParse(input);
    if (!parsed.success) return { success: false, message: "ألوان غير صالحة" };
    const { storeId, primaryColor, secondaryColor } = parsed.data;
    await guard(storeId);

    // themeConfig.tokenOverrides wins over the flat fields when resolving the
    // theme, so keep both in sync — and let the readable text colors be recomputed.
    await mutateAppearance(
      storeId,
      (a) => {
        const tokenOverrides = { ...(a.themeConfig.tokenOverrides ?? {}), primary: primaryColor, secondary: secondaryColor };
        delete tokenOverrides.primaryForeground;
        delete tokenOverrides.secondaryForeground;
        return { ...withConfig(a, { tokenOverrides }), primaryColor, secondaryColor };
      },
      input.target,
    );
    return { success: true, message: "تم حفظ الألوان بنجاح" };
  } catch {
    return { success: false, message: "حدث خطأ أثناء الحفظ" };
  }
}

// ─── Layout overrides ─────────────────────────────────────────────────────────

export async function UpdateThemeLayoutAction({
  storeId,
  overrides,
  target,
}: { storeId: string; overrides: Partial<ThemeLayout> } & Target): Promise<ActionResult> {
  try {
    if ("colorMode" in overrides && !isColorMode(overrides.colorMode)) return { success: false, message: "الوضع غير صالح" };
    if ("modeToggle" in overrides && typeof overrides.modeToggle !== "boolean") return { success: false, message: "الوضع غير صالح" };
    await guard(storeId);
    await mutateAppearance(
      storeId,
      (a) => ({
        ...withConfig(a, { layoutOverrides: { ...(a.themeConfig.layoutOverrides ?? {}), ...overrides } }),
        ...(overrides.navbar ? { navbarVariant: overrides.navbar } : {}),
      }),
      target,
    );
    return { success: true, message: "تم حفظ إعدادات التصميم بنجاح" };
  } catch (error) {
    console.error("UpdateThemeLayoutAction:", error);
    return { success: false, message: "حصل خطأ أثناء حفظ إعدادات التصميم" };
  }
}

// ─── Navbar variant ───────────────────────────────────────────────────────────

const allowedNavbarVariants: StoreNavbarVariant[] = ["default", "centered", "compact"];

export async function UpdateNavbarVariantAction({
  storeId,
  variant,
  target,
}: { storeId: string; variant: StoreNavbarVariant } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    if (!allowedNavbarVariants.includes(variant)) return { success: false, message: "نوع النافبار غير صالح" };
    await mutateAppearance(
      storeId,
      (a) => ({
        ...withConfig(a, { layoutOverrides: { ...(a.themeConfig.layoutOverrides ?? {}), navbar: variant } }),
        navbarVariant: variant,
      }),
      target,
    );
    return { success: true, message: "تم تحديث شكل النافبار بنجاح" };
  } catch (error) {
    console.error("UpdateNavbarVariantAction Error:", error);
    return { success: false, message: "حصل خطأ أثناء تحديث شكل النافبار" };
  }
}

// ─── Font ─────────────────────────────────────────────────────────────────────

const VALID_FONT_IDS = [...Object.keys(ARABIC_FONTS), ...Object.keys(ENGLISH_FONTS)];
const fontSchema = z.object({
  storeId: z.string().min(1),
  fontId: z.string().refine((v) => VALID_FONT_IDS.includes(v), "خط غير صالح"),
});

export async function UpdateStoreFontAction(input: { storeId: string; fontId: string } & Target): Promise<ActionResult> {
  try {
    const parsed = fontSchema.safeParse(input);
    if (!parsed.success) return { success: false, message: "خط غير صالح" };
    await guard(parsed.data.storeId);
    await mutateAppearance(parsed.data.storeId, (a) => ({ ...a, fontId: parsed.data.fontId }), input.target);
    return { success: true, message: "تم حفظ الخط بنجاح" };
  } catch {
    return { success: false, message: "حدث خطأ أثناء الحفظ" };
  }
}

// ─── Language ─────────────────────────────────────────────────────────────────

const languageSchema = z.object({ storeId: z.string().min(1), storeLanguage: z.enum(["ar", "en"]) });

export async function UpdateStoreLanguageAction(
  input: {
    storeId: string;
    storeLanguage: "ar" | "en";
    /** Also switch to the language's default font (one undo step). */
    withDefaultFont?: boolean;
  } & Target,
): Promise<ActionResult> {
  try {
    const parsed = languageSchema.safeParse(input);
    if (!parsed.success) return { success: false, message: "لغة غير صالحة" };
    const { storeId, storeLanguage } = parsed.data;
    // Also on the settings page, where a team member with settings.edit changes it.
    await mustWorkInStore(storeId, "settings.edit");
    await mutateAppearance(
      storeId,
      (a) => ({
        ...a,
        storeLanguage,
        ...(input.withDefaultFont ? { fontId: storeLanguage === "en" ? "inter" : "cairo" } : {}),
      }),
      input.target,
    );
    return { success: true, message: storeLanguage === "ar" ? "تم التحويل إلى العربية" : "Switched to English" };
  } catch {
    return { success: false, message: "حدث خطأ أثناء الحفظ" };
  }
}

// ─── Sections visibility ──────────────────────────────────────────────────────

type HomeOverrides = { sectionOrder?: HomeSlot[] } & Partial<Record<SectionKey, boolean>>;
const homeOf = (a: Appearance) => (a.themeConfig.sectionOverrides?.home ?? {}) as HomeOverrides;
/** The order the store renders: saved, else the theme's own, else the default. */
const orderOf = (a: Appearance): HomeSlot[] =>
  homeOf(a).sectionOrder ?? getThemePreset(a.themeConfig.presetId).sections.home.sectionOrder ?? DEFAULT_SECTION_ORDER;
const blocksOf = (a: Appearance) => a.themeConfig.sectionContent?.blocks ?? {};

export async function UpdateThemeSectionsAction({
  storeId,
  page,
  updates,
  target,
}: {
  storeId: string;
  page: keyof ThemeSections;
  updates: Partial<ThemeSections[keyof ThemeSections]>;
} & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    await mutateAppearance(
      storeId,
      (a) => {
        const current = homeOf(a);
        // A newly enabled section that isn't in the saved order goes last.
        const order = orderOf(a);
        const added = (Object.entries(updates) as [SectionKey, unknown][])
          .filter(([k, v]) => v === true && !order.includes(k))
          .map(([k]) => k);
        return withConfig(a, {
          sectionOverrides: {
            ...(a.themeConfig.sectionOverrides ?? {}),
            [page]: { ...current, ...updates, ...(added.length ? { sectionOrder: [...order, ...added] } : {}) },
          },
        });
      },
      target,
    );
    return { success: true, message: "تم تحديث الأقسام بنجاح" };
  } catch (error) {
    console.error("UpdateThemeSectionsAction:", error);
    return { success: false, message: "حصل خطأ أثناء تحديث الأقسام" };
  }
}

// ─── Section order ────────────────────────────────────────────────────────────

export async function UpdateSectionOrderAction({
  storeId,
  order,
  target,
}: { storeId: string; order: HomeSlot[] } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    await mutateAppearance(
      storeId,
      (a) => {
        // Known sections and existing blocks only; a block the Studio didn't
        // know about yet keeps its place (blocks leave only by being deleted).
        const blocks = blocksOf(a);
        const next = carryBlocks(orderOf(a), sanitizeHomeOrder(order, blocks), blocks);
        return withConfig(a, {
          sectionOverrides: { ...(a.themeConfig.sectionOverrides ?? {}), home: { ...homeOf(a), sectionOrder: next } },
        });
      },
      target,
    );
    return { success: true, message: "تم حفظ ترتيب الأقسام" };
  } catch (error) {
    console.error("UpdateSectionOrderAction:", error);
    return { success: false, message: "حصل خطأ أثناء حفظ الترتيب" };
  }
}

/** Turn a section on and put it at `index` in the home order (section library "add here"). */
export async function InsertSectionAction({
  storeId,
  key,
  index,
  target,
}: { storeId: string; key: SectionKey; index: number } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    await mutateAppearance(
      storeId,
      (a) => {
        const current = homeOf(a);
        const order = orderOf(a).filter((k) => k !== key);
        const at = Math.max(0, Math.min(order.length, Math.round(index)));
        return withConfig(a, {
          sectionOverrides: {
            ...(a.themeConfig.sectionOverrides ?? {}),
            home: { ...current, [key]: true, sectionOrder: [...order.slice(0, at), key, ...order.slice(at)] },
          },
        });
      },
      target,
    );
    return { success: true, message: "اتضاف القسم" };
  } catch (error) {
    console.error("InsertSectionAction:", error);
    return { success: false, message: "حصل خطأ أثناء إضافة القسم" };
  }
}

// ─── Section content ──────────────────────────────────────────────────────────

export async function UpdateSectionContentAction({
  storeId,
  updates,
  target,
}: { storeId: string; updates: Partial<SectionContentMap> } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    // Blocks change only through the block actions below (validated there).
    const { blocks: _ignored, ...rest } = updates;
    void _ignored;
    await mutateAppearance(
      storeId,
      (a) => withConfig(a, { sectionContent: { ...(a.themeConfig.sectionContent ?? {}), ...rest } }),
      target,
    );
    return { success: true, message: "تم حفظ محتوى القسم بنجاح" };
  } catch (error) {
    console.error("UpdateSectionContentAction:", error);
    return { success: false, message: "حصل خطأ أثناء حفظ المحتوى" };
  }
}

// ─── Home blocks (images and banners between sections) ───────────────────────

class BlockLimitError extends Error {}
class MissingBlockError extends Error {}

/** A new image or banner right after `after` in the home order (first when
 *  `after` is null, last when it isn't on the page). Returns its id. */
export async function AddHomeBlockAction({
  storeId,
  kind,
  after,
  target,
}: { storeId: string; kind: HomeBlockKind; after: HomeSlot | null } & Target): Promise<ActionResult & { id?: string }> {
  try {
    await guard(storeId);
    if (kind !== "image" && kind !== "banner") return { success: false, message: "نوع غير صالح" };
    const id = newBlockId();
    await mutateAppearance(
      storeId,
      (a) => {
        const blocks = blocksOf(a);
        if (Object.keys(blocks).length >= MAX_HOME_BLOCKS) throw new BlockLimitError();
        const order = orderOf(a);
        const at = after === null ? 0 : order.includes(after) ? order.indexOf(after) + 1 : order.length;
        return withConfig(a, {
          sectionContent: { ...(a.themeConfig.sectionContent ?? {}), blocks: { ...blocks, [id]: starterBlock(kind) } },
          sectionOverrides: {
            ...(a.themeConfig.sectionOverrides ?? {}),
            home: { ...homeOf(a), sectionOrder: [...order.slice(0, at), blockSlot(id), ...order.slice(at)] },
          },
        });
      },
      target,
    );
    return { success: true, message: kind === "image" ? "اتضافت الصورة" : "اتضاف البانر", id };
  } catch (error) {
    if (error instanceof BlockLimitError) return { success: false, message: `وصلت للحد الأقصى (${MAX_HOME_BLOCKS} صورة وبانر) — امسح واحد الأول.` };
    console.error("AddHomeBlockAction:", error);
    return { success: false, message: "حصل خطأ أثناء الإضافة" };
  }
}

/** Saves an image or banner's content (cleaned: https images, safe links, capped text). */
export async function UpdateHomeBlockAction({
  storeId,
  id,
  block,
  target,
}: { storeId: string; id: string; block: HomeBlock } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    const clean = cleanHomeBlock(block);
    if (!isBlockId(id) || !clean) return { success: false, message: "البيانات غير صالحة" };
    await mutateAppearance(
      storeId,
      (a) => {
        const blocks = blocksOf(a);
        if (!blocks[id]) throw new MissingBlockError();
        return withConfig(a, { sectionContent: { ...(a.themeConfig.sectionContent ?? {}), blocks: { ...blocks, [id]: clean } } });
      },
      target,
    );
    return { success: true, message: "تم الحفظ" };
  } catch (error) {
    if (error instanceof MissingBlockError) return { success: false, message: "الصورة دي اتمسحت من الصفحة." };
    console.error("UpdateHomeBlockAction:", error);
    return { success: false, message: "حصل خطأ أثناء الحفظ" };
  }
}

/** Removes an image or banner from the page and deletes its content. */
export async function DeleteHomeBlockAction({ storeId, id, target }: { storeId: string; id: string } & Target): Promise<ActionResult> {
  try {
    await guard(storeId);
    if (!isBlockId(id)) return { success: false, message: "البيانات غير صالحة" };
    await mutateAppearance(
      storeId,
      (a) => {
        const { [id]: _removed, ...blocks } = blocksOf(a);
        void _removed;
        const home = homeOf(a);
        return withConfig(a, {
          sectionContent: { ...(a.themeConfig.sectionContent ?? {}), blocks },
          ...(home.sectionOrder
            ? {
                sectionOverrides: {
                  ...(a.themeConfig.sectionOverrides ?? {}),
                  home: { ...home, sectionOrder: home.sectionOrder.filter((slot) => !(isBlockSlot(slot) && slot === blockSlot(id))) },
                },
              }
            : {}),
        });
      },
      target,
    );
    return { success: true, message: "اتمسحت" };
  } catch (error) {
    console.error("DeleteHomeBlockAction:", error);
    return { success: false, message: "حصل خطأ أثناء المسح" };
  }
}
