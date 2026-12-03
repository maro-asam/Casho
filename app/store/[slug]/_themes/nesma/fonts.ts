import { Rubik } from "next/font/google";

/** Nesma's one face beside the store font: Rubik — soft, rounded corners and
 *  open counters, with Arabic and Latin of its own — sets headings, the mark,
 *  prices and numbers (`--ns-face`). Body text keeps the merchant's store font,
 *  so the page reads in their voice and the headings stay calm and clear. */
export const nesmaDisplay = Rubik({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nesma-display",
  display: "swap",
});
