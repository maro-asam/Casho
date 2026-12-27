import { Barlow_Condensed, Readex_Pro } from "next/font/google";

/** Casho Warsha's faces. Readex Pro — an even, engineered Arabic — sets
 *  headings and labels; Barlow Condensed, the letters of road signs and part
 *  boxes, sets Latin words, part numbers and big figures. Barlow comes first in
 *  the stack, so Arabic glyphs fall to Readex. Body text keeps the store font. */
export const warshaArabic = Readex_Pro({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-warsha-arabic",
  display: "swap",
});

/** No metric fallback: next/font would add a local Arial-like face right after
 *  Barlow, and that face has Arabic glyphs — it would take Arabic text away
 *  from Readex. */
export const warshaLatin = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-warsha-latin",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
});
