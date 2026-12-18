import { Noto_Naskh_Arabic } from "next/font/google";

/** Beit's display face beside the store font: Noto Naskh Arabic — a calm,
 *  bookish naskh with the weight of carved wood — sets headings and the mark
 *  (`--bt-face`). Latin letters in a heading fall through to the store font.
 *  Body text, prices and numbers keep the merchant's store font (`--bt-num`),
 *  so figures stay crisp and tabular. */
export const beitDisplay = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["500", "600", "700"],
  variable: "--font-beit-display",
  display: "swap",
});
