import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Casho's own pages share one look: colors come from the tokens (`--sys-*`, `primary`,
 * `muted`, `--al-*`), never from Tailwind's palette. A page that brings its own
 * `bg-emerald-500` or `text-zinc-600` is how pages drift apart, so it fails here.
 */
const ROOTS = ["app/(merchant)", "app/admin", "app/sales", "app/(auth)", "app/(welcome)/(pages)", "app/(welcome)/themes", "app/(welcome)/_components/themes", "app/(welcome)/_components/apple", "components/saas-page", "components/leads", "components/sales", "components/entitlements"];

/** Pictures of something else: printed paper, theme thumbnails, app icons, color pickers, snow. */
const DRAWINGS = ["/print/", "theme-previews.tsx", "apps/_components/app-ui.tsx", "ColorInput.tsx", "banner-form.tsx", "WelcomeSnow.tsx"];

const PALETTE = /(?:^|[\s"'`:!])(?:bg|text|border|ring|from|to|via|fill|stroke|divide)(?:-[tbsexy])?-(?:emerald|green|red|amber|orange|yellow|purple|violet|pink|rose|sky|blue|indigo|teal|cyan|lime|fuchsia|zinc|slate|gray|neutral|stone)-\d{2,3}\b/;

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    return e.isDirectory() ? files(path) : path.endsWith(".tsx") ? [path] : [];
  });
}

describe("one design system", () => {
  it("no page brings its own palette", () => {
    const strays = ROOTS.flatMap(files)
      .filter((path) => !DRAWINGS.some((d) => path.includes(d)))
      .flatMap((path) =>
        readFileSync(path, "utf8")
          .split("\n")
          .flatMap((line, i) => (PALETTE.test(line) ? [`${path}:${i + 1}`] : [])),
      );
    expect(strays).toEqual([]);
  });
});
