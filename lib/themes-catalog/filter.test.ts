import { describe, expect, it } from "vitest";
import { THEME_CATALOG } from "./catalog";
import { NO_FILTERS, activeCount, countOptions, filterThemes, readFilters, writeFilters } from "./filter";

const ctx = { live: new Set(["clothes", "qirat"]), popular: ["default", "riwaq", "dune"] };
const ids = (over: Partial<typeof NO_FILTERS>) => filterThemes({ ...NO_FILTERS, ...over }, ctx).map((t) => t.id);

describe("theme gallery filters", () => {
  it("shows every theme with no filters, real screenshots first", () => {
    const all = filterThemes(NO_FILTERS, ctx);
    expect(all).toHaveLength(THEME_CATALOG.length);
    const firstDrawn = all.findIndex((t) => !t.shot);
    expect(all.slice(firstDrawn).every((t) => !t.shot)).toBe(true);
  });

  it("puts themes made for the picked field first", () => {
    expect(ids({ fields: ["food"] })[0]).toBe("bunn");
    expect(ids({ fields: ["health"] })[0]).toBe("medical");
  });

  it("widens inside a group and narrows across groups", () => {
    expect(ids({ fields: ["books", "grocery"] }).sort()).toEqual(["market", "waraq"]);
    expect(ids({ fields: ["fashion"], styles: ["bold"], live: true })).toEqual(["clothes"]);
  });

  it("counts match what each option then shows", () => {
    const f = { ...NO_FILTERS, styles: ["elegant" as const] };
    const n = countOptions(f, ctx);
    expect(n.fields.jewelry).toBe(filterThemes({ ...f, fields: ["jewelry"] }, ctx).length);
    expect(n.live).toBe(1);
  });

  it("sorts by use and by age", () => {
    expect(ids({ sort: "popular" }).slice(0, 3)).toEqual(ctx.popular);
    expect(ids({ sort: "newest" })[0]).toBe(THEME_CATALOG[THEME_CATALOG.length - 1].id);
  });

  it("round-trips through the URL, keeps other params and drops junk", () => {
    const f = { fields: ["fashion" as const, "beauty" as const], styles: ["bold" as const], live: true, query: "قهوة", sort: "newest" as const };
    const url = writeFilters(f, "ref=abc&field=old");
    expect(url).toContain("ref=abc");
    expect(readFilters(url)).toEqual(f);
    expect(readFilters("field=nope&sort=x")).toEqual(NO_FILTERS);
    expect(writeFilters(NO_FILTERS, "field=fashion")).toBe("");
    expect(activeCount(f)).toBe(4);
  });
});
