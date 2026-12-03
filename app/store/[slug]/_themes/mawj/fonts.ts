import { Baloo_Bhaijaan_2 } from "next/font/google";

/** Mawj's one face beside the store font: Baloo Bhaijaan 2 — round, full and
 *  friendly, with Arabic and Latin of its own, the same voice as the bold
 *  rounded lettering in the store's own designed banners and product art. It
 *  sets headings, the mark, prices and numbers (`--mw-face`); body text keeps
 *  the merchant's store font. */
export const mawjDisplay = Baloo_Bhaijaan_2({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-mawj-display",
  display: "swap",
});
