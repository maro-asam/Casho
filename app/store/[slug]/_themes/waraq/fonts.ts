import { Marhey, Reem_Kufi } from "next/font/google";

/** Waraq's two faces beside the store font.
 *  Reem Kufi — a clean geometric kufi, the lettering on a school notebook's
 *  cover — sets headings and the mark (`--wq-face`).
 *  Marhey — a rounded hand — writes the small margin notes: kickers, the
 *  sticky notes' names, the notebook's scribbles (`--wq-hand`).
 *  Latin letters fall through to the store font. Body text, prices and
 *  numbers keep the merchant's store font (`--wq-num`). */
export const waraqDisplay = Reem_Kufi({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-waraq-display",
  display: "swap",
});

export const waraqHand = Marhey({
  subsets: ["arabic", "latin"],
  weight: ["400", "600"],
  variable: "--font-waraq-hand",
  display: "swap",
});
