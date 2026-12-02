import { Aref_Ruqaa, El_Messiri } from "next/font/google";

/** Farha's faces. El Messiri — a warm, rounded display face with Arabic and
 *  Latin of its own — sets headings, the mark, prices and numbers through one
 *  stack (`--fr-face`). Aref Ruqaa, a Ruqʿah hand, writes what a person would
 *  write by hand: the gift card, the tags' "مع حب" and the small kickers
 *  (`--fr-hand`). Body text keeps the merchant's store font. */
export const farhaDisplay = El_Messiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-farha-display",
  display: "swap",
});

export const farhaHand = Aref_Ruqaa({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-farha-hand",
  display: "swap",
});
