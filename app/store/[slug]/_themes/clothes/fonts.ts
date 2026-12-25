import { Alexandria, Archivo } from "next/font/google";

/** Casho Clothes's display faces. Alexandria — a modern geometric Arabic with
 *  real heavy weights — sets headings, the masthead and the marquee; Archivo
 *  (wide, sporty Latin) sets Latin words, sizes and big numbers. The stack lists
 *  Archivo first, so Latin glyphs come from it and Arabic ones fall to
 *  Alexandria. Body text, prices and numbers in copy keep the store font. */
export const clothesArabic = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-clothes-arabic",
  display: "swap",
});

/** No metric fallback: next/font would add a local Arial-like face right after
 *  Archivo, and that face has Arabic glyphs — it would take Arabic text away
 *  from Alexandria. */
export const clothesLatin = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-clothes-latin",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
});
