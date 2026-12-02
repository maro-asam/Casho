// Home blocks: images and banners a merchant places between any two home
// sections, as many as they like. Pure rules (no DB) shared by the Studio,
// the theme actions and the storefront.
//
// A block's content is `sectionContent.blocks[id]` (HomeBlock); its place is a
// `block:<id>` slot in `sectionOverrides.home.sectionOrder`. Storage is lenient
// (a half-typed link is kept while the merchant edits); the storefront is
// strict — every href comes from `resolveBlockLink`, which reuses the banner
// rules, so a block can never render an unsafe or dead link.

import {
  BANNER_CTA_MAX,
  BANNER_SUBTITLE_MAX,
  BANNER_TITLE_MAX,
  BANNER_VALUE_MAX,
  resolveBannerLink,
  type BannerLink,
} from "@/lib/banners/banner-link";
import {
  DEFAULT_SECTION_ORDER,
  type BlockSlot,
  type HomeBlock,
  type HomeBlockLink,
  type HomeBlockLinkType,
  type HomeSlot,
  type SectionKey,
} from "@/types/store-theme.types";

export const BLOCK_PREFIX = "block:";
/** Enough for a long landing page; keeps the JSON and the Studio list sane. */
export const MAX_HOME_BLOCKS = 24;
export const BLOCK_ALT_MAX = 120;
const URL_MAX = 1000;
const ID_RE = /^[a-z0-9]{6,16}$/;

const LINK_TYPES: readonly HomeBlockLinkType[] = ["NONE", "PRODUCTS", "FEATURED", "CATEGORY", "PRODUCT", "SEARCH", "PAGE", "WHATSAPP", "URL"];
const SECTION_KEYS = new Set<string>(DEFAULT_SECTION_ORDER);

export const isBlockId = (v: unknown): v is string => typeof v === "string" && ID_RE.test(v);
export const isBlockSlot = (v: unknown): v is BlockSlot => typeof v === "string" && v.startsWith(BLOCK_PREFIX) && isBlockId(v.slice(BLOCK_PREFIX.length));
export const blockSlot = (id: string): BlockSlot => `${BLOCK_PREFIX}${id}`;
export const blockIdOf = (slot: BlockSlot) => slot.slice(BLOCK_PREFIX.length);
export const isHomeSectionKey = (v: unknown): v is SectionKey => typeof v === "string" && SECTION_KEYS.has(v);

/** A fresh id: 10 lowercase hex characters. */
export function newBlockId() {
  return globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 10);
}

// ── Cleaning (Studio → action) ───────────────────────────────────────────────

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const opt = (v: unknown, max: number) => text(v, max) || undefined;

/** An https image address, or undefined. */
export function cleanImageUrl(v: unknown) {
  const url = text(v, URL_MAX);
  return /^https:\/\/[^\s"'<>]+$/i.test(url) ? url : undefined;
}

/** Width ÷ height, only when believable (a 1:10 strip up to a 10:1 band). */
export function cleanRatio(v: unknown) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0.1 && v <= 10 ? Math.round(v * 10_000) / 10_000 : undefined;
}

/** Keeps the fields the link's type uses. Incomplete targets are kept (the
 *  merchant may still be picking) and simply resolve to "all products". */
export function cleanBlockLink(v: unknown): HomeBlockLink | undefined {
  if (!v || typeof v !== "object") return undefined;
  const input = v as Record<string, unknown>;
  const type = LINK_TYPES.find((t) => t === input.type);
  if (!type) return undefined;
  switch (type) {
    case "CATEGORY":
      return { type, ...(opt(input.categoryId, 64) && { categoryId: opt(input.categoryId, 64) }) };
    case "PRODUCT":
      return {
        type,
        ...(opt(input.productId, 64) && { productId: opt(input.productId, 64) }),
        ...(opt(input.label, 160) && { label: opt(input.label, 160) }),
        ...(cleanImageUrl(input.thumb) && { thumb: cleanImageUrl(input.thumb) }),
      };
    case "SEARCH":
    case "PAGE":
    case "WHATSAPP":
      return { type, ...(opt(input.value, type === "WHATSAPP" ? 300 : BANNER_VALUE_MAX) && { value: opt(input.value, type === "WHATSAPP" ? 300 : BANNER_VALUE_MAX) }) };
    case "URL":
      return { type, ...(opt(input.value, BANNER_VALUE_MAX) && { value: opt(input.value, BANNER_VALUE_MAX) }), ...(input.newTab === true && { newTab: true }) };
    default:
      return { type };
  }
}

/** A block as the Studio sent it → what gets stored, or null when it isn't one. */
export function cleanHomeBlock(v: unknown): HomeBlock | null {
  if (!v || typeof v !== "object") return null;
  const input = v as Record<string, unknown>;
  if (input.kind !== "image" && input.kind !== "banner") return null;
  const image = cleanImageUrl(input.image);
  const mobileImage = cleanImageUrl(input.mobileImage);
  const block: HomeBlock = { kind: input.kind };
  if (image) block.image = image;
  if (mobileImage) block.mobileImage = mobileImage;
  const ratio = image ? cleanRatio(input.ratio) : undefined;
  const mobileRatio = mobileImage ? cleanRatio(input.mobileRatio) : undefined;
  if (ratio) block.ratio = ratio;
  if (mobileRatio) block.mobileRatio = mobileRatio;
  if (input.width === "full" || input.width === "contained") block.width = input.width;
  const alt = opt(input.alt, BLOCK_ALT_MAX);
  if (alt) block.alt = alt;
  const link = cleanBlockLink(input.link);
  if (link) block.link = link;
  if (block.kind === "banner") {
    const headline = opt(input.headline, BANNER_TITLE_MAX);
    const subheadline = opt(input.subheadline, BANNER_SUBTITLE_MAX);
    const buttonText = opt(input.buttonText, BANNER_CTA_MAX);
    if (headline) block.headline = headline;
    if (subheadline) block.subheadline = subheadline;
    if (buttonText) block.buttonText = buttonText;
    if (input.textAlign === "left" || input.textAlign === "center" || input.textAlign === "right") block.textAlign = input.textAlign;
    if (typeof input.overlayOpacity === "number" && Number.isFinite(input.overlayOpacity)) {
      block.overlayOpacity = Math.min(90, Math.max(0, Math.round(input.overlayOpacity)));
    }
  }
  return block;
}

/** What a new block starts as (the Studio opens it right away to fill in). */
export function starterBlock(kind: HomeBlock["kind"]): HomeBlock {
  return kind === "image"
    ? { kind, width: "full", link: { type: "NONE" } }
    : { kind, link: { type: "PRODUCTS" }, textAlign: "center", overlayOpacity: 40 };
}

/** The block has what it needs to show on the live store. */
export function blockIsReady(block: HomeBlock) {
  return block.kind === "image" ? Boolean(block.image) : Boolean(block.image || block.headline);
}

// ── Links (storefront) ───────────────────────────────────────────────────────

export type BlockLinkTargets = {
  /** Category id → slug, for this store only. */
  categories: ReadonlyMap<string, string>;
  /** Product id → slug and whether it's shown, for this store only. */
  products: ReadonlyMap<string, { slug: string; isActive: boolean }>;
  whatsapp?: string | null;
};

/** A block's link → where a click goes (null = not clickable). Targets from
 *  another store simply aren't in the maps, so they degrade like a deleted one. */
export function resolveBlockLink(link: HomeBlockLink | undefined, targets: BlockLinkTargets): BannerLink | null {
  if (!link || link.type === "NONE") return null;
  const category = link.categoryId ? targets.categories.get(link.categoryId) : undefined;
  const product = link.productId ? targets.products.get(link.productId) : undefined;
  return resolveBannerLink(
    {
      linkType: link.type,
      linkValue: link.value ?? null,
      openInNewTab: Boolean(link.newTab),
      linkCategory: category ? { slug: category } : null,
      linkProduct: product ?? null,
    },
    { whatsapp: targets.whatsapp },
  );
}

/** A custom link the storefront would refuse (shown as a hint in the Studio). */
export function blockUrlLooksWrong(value: string | undefined) {
  const v = value?.trim() ?? "";
  if (!v) return false;
  return !(/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v) || (v.startsWith("/") && !v.startsWith("//") && !/\s/.test(v)));
}

// ── Order ────────────────────────────────────────────────────────────────────

/** A home order from the Studio → known sections and existing blocks, once each. */
export function sanitizeHomeOrder(order: unknown, blocks: Record<string, HomeBlock> | undefined): HomeSlot[] {
  if (!Array.isArray(order)) return [];
  const seen = new Set<string>();
  const out: HomeSlot[] = [];
  for (const slot of order) {
    if (typeof slot !== "string" || seen.has(slot)) continue;
    if (isHomeSectionKey(slot) || (isBlockSlot(slot) && blocks?.[blockIdOf(slot)])) {
      seen.add(slot);
      out.push(slot);
    }
  }
  return out;
}

/** Block slots of `order` whose block still exists, in order. */
export function blockSlotsIn(order: readonly HomeSlot[] | undefined, blocks: Record<string, HomeBlock> | undefined): BlockSlot[] {
  return (order ?? []).filter((s): s is BlockSlot => isBlockSlot(s) && Boolean(blocks?.[blockIdOf(s)]));
}

/**
 * Puts back every block of `previous` that `next` lacks, right after the slot
 * it followed (the nearest one before it that `next` has too), or first when
 * nothing came before it. Used when the merchant switches theme (`next` = the
 * new theme's sections) and as a guard on reorders, so a block is only ever
 * removed by deleting it.
 */
export function carryBlocks(previous: readonly HomeSlot[], next: readonly HomeSlot[], blocks: Record<string, HomeBlock> | undefined): HomeSlot[] {
  const result: HomeSlot[] = [...next];
  let anchor: HomeSlot | null = null;
  for (const slot of previous) {
    if (result.includes(slot)) {
      anchor = slot;
      continue;
    }
    if (!isBlockSlot(slot) || !blocks?.[blockIdOf(slot)]) continue;
    result.splice(anchor === null ? 0 : result.indexOf(anchor) + 1, 0, slot);
    anchor = slot;
  }
  return result;
}
