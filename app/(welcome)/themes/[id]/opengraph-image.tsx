import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { THEME_CATALOG, catalogTheme } from "@/lib/themes-catalog/catalog";

// The share picture of a theme page: its colors, its English name (the image
// renderer can't join Arabic letters) and its real screenshot when it has one.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Casho Themes";

export function generateStaticParams() {
  return THEME_CATALOG.map((t) => ({ id: t.id }));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const theme = catalogTheme(id) ?? THEME_CATALOG[0];
  const c = theme.colors;

  let shot: string | null = null;
  if (theme.shot) {
    try {
      // next/og can't read WebP, so the share picture uses the JPEG twin.
      const file = await readFile(path.join(process.cwd(), "public", "themes", `${theme.id}-og.jpg`));
      shot = `data:image/jpeg;base64,${file.toString("base64")}`;
    } catch {
      shot = null;
    }
  }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: c.bg, color: c.fg, padding: 56, gap: 40, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 24, opacity: 0.7 }}>
            <div style={{ width: 14, height: 14, borderRadius: 99, background: c.primary }} />
            <div style={{ width: 14, height: 14, borderRadius: 99, background: c.accent }} />
            Casho Themes
          </div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{theme.name.en}</div>
          <div style={{ fontSize: 30, lineHeight: 1.35, opacity: 0.75 }}>{theme.tagline.en}</div>
          <div style={{ display: "flex", marginTop: 18 }}>
            <div style={{ display: "flex", padding: "12px 26px", borderRadius: 999, background: c.primary, color: c.dark ? "#000" : "#fff", fontSize: 24 }}>
              casho.store/themes/{theme.id}
            </div>
          </div>
        </div>
        {shot ? (
          <img src={shot} width={560} height={350} style={{ borderRadius: 18, objectFit: "cover", objectPosition: "top", boxShadow: "0 30px 60px -20px rgba(0,0,0,0.4)" }} alt="" />
        ) : (
          <div style={{ width: 460, height: 400, display: "flex", flexDirection: "column", gap: 14, padding: 24, borderRadius: 24, background: c.accent }}>
            <div style={{ height: 150, borderRadius: 16, background: c.primary }} />
            <div style={{ display: "flex", gap: 14 }}>
              <div style={{ flex: 1, height: 170, borderRadius: 14, background: c.bg }} />
              <div style={{ flex: 1, height: 170, borderRadius: 14, background: c.bg }} />
            </div>
          </div>
        )}
      </div>
    ),
    size,
  );
}
