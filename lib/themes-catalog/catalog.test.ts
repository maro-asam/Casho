import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { THEME_PRESET_IDS, getThemePreset, isPresetOpenTo } from "@/constants/store-themes";
import { THEME_CATALOG, THEME_FIELDS, catalogTheme, isNewTheme, matchesQuery, newestThemes, relatedThemes, trendingThemes, usedFields } from "./catalog";

describe("Casho Themes catalog", () => {
  it("lists every theme open to all stores, in the order they shipped, and no other", () => {
    const open = THEME_PRESET_IDS.filter((id) => isPresetOpenTo(id));
    expect(THEME_CATALOG.map((t) => t.id)).toEqual(open);
    expect(catalogTheme("mawj")).toBeUndefined();
  });

  it("uses each preset's own fields", () => {
    for (const t of THEME_CATALOG) expect(t.fields).toEqual(getThemePreset(t.id).categories);
  });

  it("has copy in both languages for every theme", () => {
    for (const t of THEME_CATALOG) {
      for (const k of ["name", "tagline", "about", "bestFor"] as const) {
        expect(t[k].ar.length, `${t.id}.${k}.ar`).toBeGreaterThan(1);
        expect(t[k].en.length, `${t.id}.${k}.en`).toBeGreaterThan(1);
        expect(t[k].en, `${t.id}.${k}.en`).not.toMatch(/[\u0600-\u06FF]/);
      }
      expect(t.highlights.ar.length).toBeGreaterThanOrEqual(4);
      expect(t.highlights.en.length).toBe(t.highlights.ar.length);
    }
  });

  it("shows every theme with its own demo store and real screenshots, never a drawing", () => {
    expect(new Set(THEME_CATALOG.map((t) => t.demo)).size).toBe(THEME_CATALOG.length);
    for (const t of THEME_CATALOG) for (const file of ["desktop.webp", "mobile.webp", "og.jpg"]) expect(existsSync(`public/themes/${t.id}-${file}`), `${t.id}-${file}`).toBe(true);
  });

  it("names a label for every field a theme uses", () => {
    for (const f of usedFields()) expect(THEME_FIELDS[f].ar).toBeTruthy();
  });

  it("orders trending by stores using it, ties in catalog order", () => {
    const top = trendingThemes({ clothes: 9, riwaq: 9, waraq: 2 }, 4).map((t) => t.id);
    expect(top).toEqual(["riwaq", "clothes", "waraq", "default"]);
    expect(trendingThemes({ ghost: 50 }, 1)[0].id).toBe("default");
  });

  it("marks the last shipped themes as new, newest first", () => {
    expect(newestThemes()[0].id).toBe(THEME_CATALOG[THEME_CATALOG.length - 1].id);
    expect(isNewTheme(THEME_CATALOG[THEME_CATALOG.length - 1].id)).toBe(true);
    expect(isNewTheme("default")).toBe(false);
  });

  it("relates themes by the fields they share", () => {
    const related = relatedThemes("clothes").map((t) => t.id);
    expect(related).not.toContain("clothes");
    expect(related).toContain("hendam");
  });

  it("searches names, taglines and fields in both languages", () => {
    const hits = (q: string) => THEME_CATALOG.filter((t) => matchesQuery(t, q)).map((t) => t.id);
    expect(hits("قهوة")).toContain("bunn");
    expect(hits("jewelry")).toContain("qirat");
    expect(hits("")).toHaveLength(THEME_CATALOG.length);
  });
});
