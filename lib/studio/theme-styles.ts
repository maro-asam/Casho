import type { ThemePresetId } from "@/types/store-theme.types";

/**
 * Ready-made styles per theme (Studio → التصميم → «ستايلات جاهزة»): brand
 * colors (primary / secondary / accent) and an Arabic font picked to suit
 * that theme's character. They never touch page colors (background / text),
 * so the theme's light and dark surfaces stay as designed. `name` is a key
 * the Studio labels (STYLE_NAMES), so it's translated there.
 */
export type ThemeStyle = {
  id: string;
  name: StyleName;
  primary: string;
  secondary: string;
  accent: string;
  /** Arabic font id (constants/arabic-fonts); an English store keeps its font. */
  font: string;
};

export const STYLE_NAMES = [
  "ocean", "emerald", "plum", "coral", "terracotta", "olive", "indigo", "rose", "navy", "rust", "forest", "sand",
  "slate", "wine", "moss", "blue", "orange", "purple", "red", "royal", "crimson", "black", "green", "teal",
  "volt", "gold", "cyan", "lime", "graphite", "pink", "noir", "burgundy", "roseGold", "mocha", "cafe", "cherry",
  "violet", "camel", "lavender", "maroon", "sunset", "charcoal",
] as const;
export type StyleName = (typeof STYLE_NAMES)[number];

type Row = [StyleName, string, string, string, string];

const ROWS: Record<ThemePresetId, Row[]> = {
  default: [
    ["ocean", "#2563eb", "#eff6ff", "#dbeafe", "cairo"],
    ["emerald", "#059669", "#ecfdf5", "#d1fae5", "tajawal"],
    ["plum", "#7c3aed", "#f5f3ff", "#ede9fe", "readex-pro"],
    ["coral", "#e11d48", "#fff1f2", "#ffe4e6", "alexandria"],
  ],
  riwaq: [
    ["terracotta", "#8a3a24", "#ead9c6", "#f0d8c4", "amiri"],
    ["olive", "#5b6b2e", "#e7e5d2", "#e2e6c8", "el-messiri"],
    ["indigo", "#2f3e75", "#e1e3ee", "#d9dff1", "amiri"],
    ["rose", "#9c3b52", "#f1dfe1", "#f3d6dc", "noto-sans-arabic"],
  ],
  mada: [
    ["navy", "#1d3557", "#e9edf3", "#a8dadc", "alexandria"],
    ["plum", "#4a1d4f", "#f1e9f1", "#f4b6c2", "readex-pro"],
    ["rust", "#7a2e12", "#f2e8e2", "#f6c453", "tajawal"],
    ["forest", "#1f3d2b", "#e8efe9", "#c3e88d", "cairo"],
  ],
  dune: [
    ["sand", "#3b3228", "#ebe5dc", "#b08a5a", "amiri"],
    ["slate", "#2f3a45", "#e3e7ea", "#6b8aa3", "ibm-plex-sans-arabic"],
    ["wine", "#4a1e25", "#eee3e3", "#9c4a52", "el-messiri"],
    ["moss", "#2f3a2a", "#e5e8df", "#7d8f5a", "noto-sans-arabic"],
  ],
  maximize: [
    ["blue", "#1d4ed8", "#e8eefc", "#dbe6ff", "cairo"],
    ["orange", "#ea580c", "#fff1e8", "#ffedd5", "tajawal"],
    ["purple", "#6d28d9", "#f1ebfd", "#ede9fe", "readex-pro"],
    ["red", "#dc2626", "#fdecec", "#fee2e2", "almarai"],
  ],
  cello: [
    ["royal", "#1447e6", "#fdc500", "#e9effd", "cairo"],
    ["crimson", "#b91c1c", "#fbbf24", "#fde8e8", "tajawal"],
    ["forest", "#166534", "#f59e0b", "#e7f5ec", "almarai"],
    ["black", "#111827", "#22d3ee", "#eef1f5", "readex-pro"],
  ],
  medical: [
    ["blue", "#1e5fa8", "#e5eef8", "#dbe8f6", "ibm-plex-sans-arabic"],
    ["green", "#2f855a", "#e6f4ec", "#d8efe2", "tajawal"],
    ["plum", "#6b3fa0", "#efe8f6", "#e8def4", "readex-pro"],
    ["navy", "#1e3a5f", "#e6ebf2", "#d9e3ef", "cairo"],
  ],
  gym: [
    ["volt", "#c6f432", "#efece6", "#1f280a", "alexandria"],
    ["orange", "#ff6a00", "#efece6", "#2a1708", "cairo"],
    ["blue", "#2e7dff", "#efece6", "#0c1a2a", "readex-pro"],
    ["gold", "#f5b700", "#efece6", "#2a220a", "almarai"],
  ],
  market: [
    ["green", "#16a34a", "#e9f8ee", "#e9f8ee", "tajawal"],
    ["red", "#e11d48", "#ffe9ee", "#ffe9ee", "cairo"],
    ["blue", "#0a84ff", "#e6f2ff", "#e6f2ff", "readex-pro"],
    ["purple", "#8b5cf6", "#f1ecfe", "#f1ecfe", "almarai"],
  ],
  stage: [
    ["graphite", "#1d1d1f", "#f0f0f2", "#f5f5f7", "ibm-plex-sans-arabic"],
    ["green", "#248a3d", "#e8f5ec", "#f5f5f7", "cairo"],
    ["pink", "#d6336c", "#fbe7ef", "#f5f5f7", "readex-pro"],
    ["orange", "#f56300", "#fff0e5", "#f5f5f7", "alexandria"],
  ],
  qirat: [
    ["emerald", "#0f3d33", "#e6efe9", "#c2a35a", "amiri"],
    ["burgundy", "#4a1420", "#f3e6e6", "#c9a063", "el-messiri"],
    ["navy", "#14213d", "#e7eaf1", "#c9a96e", "amiri"],
    ["roseGold", "#3a2328", "#f6ebe7", "#c98f7a", "noto-sans-arabic"],
  ],
  arena: [
    ["cyan", "#22d3ee", "#38bdf8", "#0b2530", "alexandria"],
    ["lime", "#84cc16", "#22c55e", "#14250a", "cairo"],
    ["red", "#f43f5e", "#fb923c", "#2a0d14", "readex-pro"],
    ["gold", "#f59e0b", "#fbbf24", "#2a1d06", "almarai"],
  ],
  bunn: [
    ["mocha", "#4b2e1e", "#efe2cf", "#b5652b", "el-messiri"],
    ["cafe", "#1f3b2d", "#e8e6d6", "#c08a3e", "amiri"],
    ["navy", "#1c2a3a", "#e9e4d8", "#c4813e", "cairo"],
    ["cherry", "#5a1a1f", "#f1e2d6", "#d0703a", "noto-sans-arabic"],
  ],
  marsam: [
    ["violet", "#111113", "#e7e6e1", "#7c3aed", "ibm-plex-sans-arabic"],
    ["orange", "#111113", "#e7e6e1", "#ff5a1f", "readex-pro"],
    ["green", "#0f1f17", "#e5e9e3", "#10b981", "alexandria"],
    ["pink", "#14183a", "#e6e6ee", "#ec4899", "cairo"],
  ],
  hendam: [
    ["noir", "#111111", "#eeeeee", "#8b6f47", "ibm-plex-sans-arabic"],
    ["olive", "#3d4430", "#eceae2", "#a36a3d", "alexandria"],
    ["navy", "#1b2a4a", "#eceff3", "#c0392b", "el-messiri"],
    ["camel", "#5a3e2b", "#f2ebe2", "#c27c4e", "readex-pro"],
  ],
  farha: [
    ["rose", "#9d174d", "#fde7ef", "#e11d74", "el-messiri"],
    ["navy", "#1e2a4a", "#f3ead9", "#c8963e", "amiri"],
    ["forest", "#14532d", "#e3f4ea", "#d4497a", "tajawal"],
    ["lavender", "#4c1d95", "#efe7fb", "#d6336c", "cairo"],
  ],
  nesma: [
    ["teal", "#0f5257", "#e3eff0", "#e0a43a", "tajawal"],
    ["maroon", "#5c1a2b", "#f3e6e8", "#d4a24c", "el-messiri"],
    ["forest", "#1f4d3a", "#e5efe9", "#d29a3a", "cairo"],
    ["black", "#1c1c1c", "#eeeeee", "#c9a227", "alexandria"],
  ],
  mawj: [
    ["coral", "#c2512e", "#fbe9e2", "#f29e7a", "cairo"],
    ["teal", "#0f6e70", "#e0f1f1", "#46b3a8", "tajawal"],
    ["navy", "#15325a", "#e3eaf3", "#e8b04b", "alexandria"],
    ["sunset", "#7a2f5b", "#f6e6ee", "#f08a5d", "readex-pro"],
  ],
  beit: [
    ["olive", "#3e4a2f", "#e7e4d6", "#8f6a3a", "amiri"],
    ["navy", "#1f2b3d", "#e6e5df", "#a0683a", "noto-sans-arabic"],
    ["terracotta", "#6b2e1f", "#efe2d6", "#c07a45", "el-messiri"],
    ["charcoal", "#2b2b2b", "#e9e6e1", "#9a7b5a", "ibm-plex-sans-arabic"],
  ],
  waraq: [
    ["forest", "#1f5b3e", "#e8eedc", "#e0752d", "tajawal"],
    ["purple", "#4b2a7a", "#efe6f5", "#e64980", "cairo"],
    ["black", "#1b1b1b", "#efeae0", "#2f6fdb", "alexandria"],
    ["teal", "#0f5e6b", "#e4f0ee", "#f2a516", "readex-pro"],
  ],
  clothes: [
    ["navy", "#14213d", "#eef0f5", "#fca311", "cairo"],
    ["olive", "#3d4430", "#eceae2", "#d4a017", "tajawal"],
    ["purple", "#2d1b4e", "#f0ebf7", "#ff3e8a", "readex-pro"],
    ["noir", "#111111", "#f3f3f1", "#c8f031", "ibm-plex-sans-arabic"],
  ],
  warsha: [
    ["red", "#1a1c20", "#ececec", "#e5352b", "cairo"],
    ["navy", "#12233f", "#e6ebf2", "#ff8a1f", "ibm-plex-sans-arabic"],
    ["teal", "#0f3338", "#e3ecec", "#37c2a4", "readex-pro"],
    ["blue", "#2a3138", "#e8ebee", "#3b9dff", "alexandria"],
  ],
};

export function themeStyles(id: ThemePresetId): ThemeStyle[] {
  return (ROWS[id] ?? []).map(([name, primary, secondary, accent, font]) => ({ id: `${id}:${name}`, name, primary, secondary, accent, font }));
}

export function findThemeStyle(themeId: ThemePresetId, styleId: string): ThemeStyle | null {
  return themeStyles(themeId).find((s) => s.id === styleId) ?? null;
}
