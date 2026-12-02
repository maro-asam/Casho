// Theme-agnostic home section engine. The merchant controls which sections
// are on and their order; each theme supplies a registry of renderers. Images
// and banners the merchant placed between sections (`block:<id>` slots) are
// drawn here for every theme — a banner through the theme's own
// `showHeroBanner` renderer, so it keeps the theme's look.

import { Fragment, type ReactNode } from "react";

import HeroBannerSection from "../../_components/sections/HeroBannerSection";
import { blockIdOf, isBlockSlot } from "@/lib/home-blocks/blocks";
import { DEFAULT_SECTION_ORDER, type HomePageSections, type HomeSlot, type SectionContentMap, type SectionKey } from "@/types/store-theme.types";
import type { HomeBlockView } from "../types";
import { renderHomeBlock } from "./home-block";
import { StudioAnchor } from "./studio-anchor";

/** Saved order first (blocks included), then any enabled section that isn't in it yet. */
export function resolveSectionOrder(sections: HomePageSections): HomeSlot[] {
  const base = sections.sectionOrder ?? DEFAULT_SECTION_ORDER;
  return [...base, ...DEFAULT_SECTION_ORDER.filter((k) => !base.includes(k) && sections[k as keyof HomePageSections] === true)];
}

export type SectionRegistry<Ctx> = Partial<Record<SectionKey, (ctx: Ctx) => ReactNode>>;

/** What the engine reads from a theme's context (every theme passes its HomeViewProps). */
type EngineCtx = { store: { slug: string }; sectionContent: SectionContentMap; blocks?: Record<string, HomeBlockView> };

/** Renders enabled sections and placed blocks in merchant order; section keys
 *  missing from the registry go to `fallback` (e.g. a shared implementation). */
export function renderSections<Ctx extends EngineCtx>({
  sections,
  registry,
  ctx,
  fallback,
}: {
  sections: HomePageSections;
  registry: SectionRegistry<Ctx>;
  ctx: Ctx;
  fallback?: (key: SectionKey) => ReactNode;
}) {
  return resolveSectionOrder(sections).map((slot) => {
    let node: ReactNode;
    if (isBlockSlot(slot)) {
      const banner = registry.showHeroBanner;
      node = renderHomeBlock(ctx.blocks?.[blockIdOf(slot)], ctx.store.slug, (heroBanner) =>
        banner ? banner({ ...ctx, sectionContent: { ...ctx.sectionContent, heroBanner } }) : <HeroBannerSection content={heroBanner} />,
      );
    } else {
      if (!sections[slot as keyof HomePageSections]) return null;
      const render = registry[slot];
      node = render ? render(ctx) : fallback?.(slot);
    }
    return node ? (
      <Fragment key={slot}>
        <StudioAnchor id={slot} />
        {node}
      </Fragment>
    ) : null;
  });
}
