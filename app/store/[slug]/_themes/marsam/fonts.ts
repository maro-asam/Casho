import { Bricolage_Grotesque, JetBrains_Mono, Readex_Pro } from "next/font/google";

/** Marsam's faces. Arabic sets in Readex Pro — a wide, modern geometric with
 *  an expansion axis the hero headline leans on; Latin (and English stores) in
 *  Bricolage Grotesque, the quirky grotesk of studio portfolios. The display
 *  stack lists Bricolage first, so Latin glyphs come from it and Arabic falls
 *  through to Readex. Labels, measurements and frame names are set in
 *  JetBrains Mono — the design tool's voice. Body text keeps the merchant's
 *  chosen store font. */
export const marsamArabic = Readex_Pro({
  subsets: ["arabic", "latin"],
  weight: "variable",
  axes: ["HEXP"],
  variable: "--font-marsam-arabic",
  display: "swap",
});

/** No metric fallback: next/font would add a local face with Arabic glyphs
 *  right after Bricolage, taking Arabic text away from Readex. */
export const marsamLatin = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz", "wdth"],
  variable: "--font-marsam-latin",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
});

export const marsamMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-marsam-mono",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
});
