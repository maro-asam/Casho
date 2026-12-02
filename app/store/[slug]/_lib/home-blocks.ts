// Server side of home blocks: the blocks this home page places, with their
// links resolved against this store's own categories and products (a target
// from elsewhere, deleted or hidden degrades to "all products").

import { prisma } from "@/lib/prisma";
import { resizeCloudinary } from "@/lib/showcase/public";
import { blockIdOf, blockSlotsIn, resolveBlockLink } from "@/lib/home-blocks/blocks";
import type { HomeSlot, SectionContentMap } from "@/types/store-theme.types";
import type { CategoryLink, HomeBlockView } from "../_themes/types";

export async function loadHomeBlocks({
  storeId,
  order,
  content,
  categories,
  whatsapp,
}: {
  storeId: string;
  order: readonly HomeSlot[];
  content: SectionContentMap;
  categories: CategoryLink[];
  whatsapp: string | null;
}): Promise<Record<string, HomeBlockView>> {
  const ids = blockSlotsIn(order, content.blocks).map(blockIdOf);
  if (ids.length === 0) return {};
  const blocks = ids.map((id) => [id, content.blocks![id]] as const);

  const productIds = [...new Set(blocks.flatMap(([, b]) => (b.link?.type === "PRODUCT" && b.link.productId ? [b.link.productId] : [])))];
  const products = productIds.length
    ? await prisma.product.findMany({ where: { storeId, id: { in: productIds } }, select: { id: true, slug: true, isActive: true } }).catch(() => [])
    : [];

  const targets = {
    categories: new Map(categories.map((c) => [c.id, c.slug])),
    products: new Map(products.map((p) => [p.id, { slug: p.slug, isActive: p.isActive }])),
    whatsapp,
  };

  return Object.fromEntries(
    blocks.map(([id, b]) => [
      id,
      {
        id,
        kind: b.kind,
        // Uploads ship at a width cap with automatic format/quality.
        image: b.image ? resizeCloudinary(b.image, 2400) : undefined,
        mobileImage: b.kind === "image" && b.mobileImage ? resizeCloudinary(b.mobileImage, 1200) : undefined,
        ratio: b.ratio,
        mobileRatio: b.mobileRatio,
        width: b.width === "contained" ? "contained" : "full",
        alt: b.alt ?? "",
        link: resolveBlockLink(b.link, targets),
        headline: b.headline,
        subheadline: b.subheadline,
        buttonText: b.buttonText,
        textAlign: b.textAlign,
        overlayOpacity: b.overlayOpacity,
      } satisfies HomeBlockView,
    ]),
  );
}
