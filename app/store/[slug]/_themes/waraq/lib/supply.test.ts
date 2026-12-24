import { describe, expect, it } from "vitest";

import type { ProductCardData } from "../../types";
import { SUPPLY_MIN, supplyList, supplyTotal } from "./supply";

const p = (id: string, categoryName: string | null, extra: Partial<ProductCardData> = {}): ProductCardData => ({
  id,
  name: id,
  slug: id,
  price: 10,
  compareAtPrice: null,
  image: "",
  isFeatured: false,
  stock: 5,
  hasOptions: false,
  categoryName,
  rating: null,
  hoverImage: null,
  sizes: [],
  colors: [],
  brand: null,
  isNew: false,
  attributes: [],
  isDigital: false,
  ...extra,
});

describe("Casho Waraq — the ready list", () => {
  it("takes the first listable product of each category, in the order given", () => {
    const list = supplyList([p("pen1", "أقلام"), p("pen2", "أقلام"), p("nb", "كشاكيل"), p("ruler", "أدوات هندسية")]);
    expect(list.map((x) => x.id)).toEqual(["pen1", "nb", "ruler"]);
  });

  it("skips sold-out products, products with options and repeats", () => {
    const list = supplyList([
      p("out", "أقلام", { stock: 0 }),
      p("opt", "أقلام", { hasOptions: true }),
      p("pen", "أقلام"),
      p("pen", "أقلام"),
      p("nb", "كشاكيل"),
      p("bag", "شنط"),
    ]);
    expect(list.map((x) => x.id)).toEqual(["pen", "nb", "bag"]);
  });

  it("counts a product without a category as its own group", () => {
    expect(supplyList([p("a", null), p("b", null), p("c", " ")]).map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("shows nothing below the minimum and stops at the maximum", () => {
    expect(supplyList([p("a", "1"), p("b", "2")])).toEqual([]);
    expect(SUPPLY_MIN).toBe(3);
    const many = Array.from({ length: 12 }, (_, i) => p(`x${i}`, `c${i}`));
    expect(supplyList(many)).toHaveLength(8);
    expect(supplyList(many, 4)).toHaveLength(4);
  });

  it("adds up only what's ticked", () => {
    const items = [p("a", "1", { price: 15 }), p("b", "2", { price: 30 }), p("c", "3", { price: 5 })];
    expect(supplyTotal(items, new Set(["a", "c"]))).toBe(20);
    expect(supplyTotal(items, new Set())).toBe(0);
  });
});
