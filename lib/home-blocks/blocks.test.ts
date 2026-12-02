import { describe, expect, it } from "vitest";

import type { HomeBlock, HomeSlot, SectionKey } from "@/types/store-theme.types";
import {
  blockIsReady,
  blockSlot,
  blockSlotsIn,
  blockUrlLooksWrong,
  carryBlocks,
  cleanBlockLink,
  cleanHomeBlock,
  isBlockSlot,
  newBlockId,
  resolveBlockLink,
  sanitizeHomeOrder,
  starterBlock,
} from "./blocks";

const IMG = "https://res.cloudinary.com/demo/image/upload/v1/casho/uploads/sections/a.jpg";
const blocks: Record<string, HomeBlock> = { aaaaaa01: { kind: "image", image: IMG }, bbbbbb02: { kind: "banner", headline: "عرض" } };

describe("block ids and slots", () => {
  it("makes ids the slot rule accepts", () => {
    const id = newBlockId();
    expect(id).toMatch(/^[a-f0-9]{10}$/);
    expect(isBlockSlot(blockSlot(id))).toBe(true);
  });

  it("refuses anything else", () => {
    for (const v of ["block:", "block:AB", "block:../x", "showHero", "block:abc def1", 3, null]) expect(isBlockSlot(v)).toBe(false);
  });
});

describe("cleanHomeBlock", () => {
  it("keeps only what the kind uses", () => {
    const image = cleanHomeBlock({ kind: "image", image: IMG, ratio: 3.2, headline: "x", width: "contained", extra: 1 });
    expect(image).toEqual({ kind: "image", image: IMG, ratio: 3.2, width: "contained" });

    const banner = cleanHomeBlock({ kind: "banner", image: IMG, headline: "  خصم  ", overlayOpacity: 300, textAlign: "right" });
    expect(banner).toEqual({ kind: "banner", image: IMG, headline: "خصم", overlayOpacity: 90, textAlign: "right" });
  });

  it("drops unsafe or odd values", () => {
    const b = cleanHomeBlock({ kind: "image", image: "javascript:alert(1)", mobileImage: "http://x.com/a.jpg", ratio: 40, alt: "x".repeat(500) });
    expect(b?.image).toBeUndefined();
    expect(b?.mobileImage).toBeUndefined();
    expect(b?.ratio).toBeUndefined();
    expect(b?.alt).toHaveLength(120);
  });

  it("rejects what isn't a block", () => {
    expect(cleanHomeBlock(null)).toBeNull();
    expect(cleanHomeBlock({ kind: "video" })).toBeNull();
  });

  it("keeps a half-picked link while editing", () => {
    expect(cleanBlockLink({ type: "CATEGORY" })).toEqual({ type: "CATEGORY" });
    expect(cleanBlockLink({ type: "URL", value: "htt", newTab: true })).toEqual({ type: "URL", value: "htt", newTab: true });
    expect(cleanBlockLink({ type: "EVIL" })).toBeUndefined();
  });

  it("starts usable and knows when it's ready", () => {
    expect(blockIsReady(starterBlock("image"))).toBe(false);
    expect(blockIsReady({ kind: "image", image: IMG })).toBe(true);
    expect(blockIsReady({ kind: "banner", headline: "x" })).toBe(true);
  });
});

describe("resolveBlockLink", () => {
  const targets = {
    categories: new Map([["cat1", "summer"]]),
    products: new Map([
      ["p1", { slug: "linen-shirt", isActive: true }],
      ["p2", { slug: "hidden", isActive: false }],
    ]),
    whatsapp: "01012345678",
  };

  it("follows the banner rules", () => {
    expect(resolveBlockLink({ type: "CATEGORY", categoryId: "cat1" }, targets)?.href).toBe("/categories/summer");
    expect(resolveBlockLink({ type: "PRODUCT", productId: "p1" }, targets)?.href).toBe("/products/linen-shirt");
    expect(resolveBlockLink({ type: "WHATSAPP", value: "hi" }, targets)?.external).toBe(true);
    expect(resolveBlockLink({ type: "NONE" }, targets)).toBeNull();
    expect(resolveBlockLink(undefined, targets)).toBeNull();
  });

  it("never strands a shopper or renders an unsafe link", () => {
    expect(resolveBlockLink({ type: "PRODUCT", productId: "p2" }, targets)?.href).toBe("/products");
    expect(resolveBlockLink({ type: "CATEGORY", categoryId: "other-store" }, targets)?.href).toBe("/products");
    expect(resolveBlockLink({ type: "URL", value: "javascript:alert(1)" }, targets)?.href).toBe("/products");
    expect(resolveBlockLink({ type: "URL", value: "https://example.com/x", newTab: true }, targets)).toEqual({ href: "https://example.com/x", external: true, newTab: true });
  });

  it("flags custom links the store would refuse", () => {
    expect(blockUrlLooksWrong("/products?sort=price-asc")).toBe(false);
    expect(blockUrlLooksWrong("https://example.com")).toBe(false);
    expect(blockUrlLooksWrong("example")).toBe(true);
    expect(blockUrlLooksWrong("")).toBe(false);
  });
});

describe("home order", () => {
  it("keeps known sections and existing blocks, once", () => {
    const order = sanitizeHomeOrder(["showHero", "block:aaaaaa01", "block:zzzzzz99", "showHero", "bogus", 7, "block:bbbbbb02"], blocks);
    expect(order).toEqual(["showHero", "block:aaaaaa01", "block:bbbbbb02"]);
    expect(sanitizeHomeOrder("nope", blocks)).toEqual([]);
  });

  it("lists the blocks of an order", () => {
    expect(blockSlotsIn(["block:aaaaaa01", "showHero", "block:zzzzzz99"], blocks)).toEqual(["block:aaaaaa01"]);
  });

  it("carries blocks to a new theme's order, after the section they followed", () => {
    const previous: HomeSlot[] = ["block:aaaaaa01", "showHero", "showSpotlight", "block:bbbbbb02", "showCategories"];
    const next: SectionKey[] = ["showHero", "showCategories", "showNewsletter"];
    expect(carryBlocks(previous, next, blocks)).toEqual(["block:aaaaaa01", "showHero", "block:bbbbbb02", "showCategories", "showNewsletter"]);
  });

  it("puts back a block a stale reorder left out", () => {
    const previous: HomeSlot[] = ["showHero", "block:aaaaaa01", "showCategories", "block:bbbbbb02"];
    expect(carryBlocks(previous, ["showCategories", "showHero", "block:bbbbbb02"], blocks)).toEqual(["showCategories", "showHero", "block:aaaaaa01", "block:bbbbbb02"]);
  });

  it("keeps two blocks after the same section in their order", () => {
    const both = { ...blocks, cccccc03: { kind: "image", image: IMG } as HomeBlock };
    const previous: HomeSlot[] = ["showHero", "block:aaaaaa01", "block:cccccc03", "showCategories"];
    expect(carryBlocks(previous, ["showCategories", "showHero"], both)).toEqual(["showCategories", "showHero", "block:aaaaaa01", "block:cccccc03"]);
  });
});
