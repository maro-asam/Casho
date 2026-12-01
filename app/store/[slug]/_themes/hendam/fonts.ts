import { IBM_Plex_Sans_Arabic, Jost } from "next/font/google";

/** Hendam's display faces: a clean fashion sans in both scripts. Arabic sets in
 *  IBM Plex Sans Arabic (light to semibold, quiet and tailored); Latin brand
 *  words, sizes and numbers in Jost, a geometric face with a fashion-house
 *  cut. The stack lists Jost first, so Latin glyphs come from it and Arabic
 *  ones fall through to Plex. Body text keeps the merchant's store font. */
export const hendamArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-hendam-arabic",
  display: "swap",
});

/** No metric fallback: next/font would add a local Arial-like face right after
 *  Jost, and that face has Arabic glyphs — it would take Arabic text away from
 *  Plex. While Jost loads, Latin falls to Plex's own Latin. */
export const hendamLatin = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-hendam-latin",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
});
