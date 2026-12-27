// The small bits Warsha adds on top of plain store data: color swatches from
// the colors' own names and pre-written WhatsApp messages.

import { swatchColor } from "../../shared/colors";
import { st } from "@/lib/i18n/storefront";

// ─── WhatsApp hand-offs ──────────────────────────────────────────────────────

/** wa.me link with a pre-written message. */
export function waWith(href: string, text: string) {
  return `${href}?text=${encodeURIComponent(text)}`;
}

/** Share link with no recipient: WhatsApp opens its contact picker. */
export function waShare(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function askAboutMessage(productName: string) {
  return st("السلام عليكم، عندي استفسار عن: {0}", productName);
}

/** Asking whether a product fits what the shopper has. */
export function askFitMessage(productName: string, ride: string) {
  return st("السلام عليكم، {0} يناسب {1}؟", productName, ride);
}

export function joinMessage(storeName: string) {
  return st("السلام عليكم، عايز أعرف كل جديد {0} أول بأول.", storeName);
}

/** "Send it to a friend": a piece the shopper wants another opinion on. */
export function hintMessage(productName: string, url: string, storeName: string) {
  return st("شوفت القطعة دي في {0} وعجبتني، إيه رأيك؟\n{1}\n{2}", storeName, productName, url);
}

/** The whole wishlist, one line per piece. */
export function wishlistMessage(items: { name: string; url: string }[], storeName: string) {
  const lines = items.map((it, i) => `${i + 1}. ${it.name}\n${it.url}`);
  return st("دي القطع اللي حفظتها من {0}\n\n{1}", storeName, lines.join("\n\n"));
}

// ─── Colors ──────────────────────────────────────────────────────────────────

/** Swatch paint for an option label: the color its name says, or null. */
export function swatchFill(label: string): string | null {
  return swatchColor(label);
}

// A print, fit or scent word sold through the "color" option.
const VARIETY = /(مشجر|مورد|كاروه|مقلم|سادة|منقوش|ليوبارد|نمر|جينز|دينم|شوكول|فانيل|فراول|عود|مسك)(?!ي)|\b(floral|plaid|striped|print|denim|leopard)\b/i;

/** Values sold through the "color" option that aren't colors (prints, fits,
 *  anything nobody can paint) are picked from boxes, not dots. */
export const isVariety = (values: string[]) => values.length > 0 && (values.some((v) => VARIETY.test(v)) || !values.some((v) => swatchFill(v)));

/** The card's sizes strip (product/SizeQuick) fits a piece in stock with
 *  sizes to pick from (up to 7, so they fit) and at most one color. */
export function sizeQuickFits(p: { stock: number; sizes: string[]; colors: string[] }) {
  return p.stock > 0 && p.sizes.length > 0 && p.sizes.length <= 7 && p.colors.length <= 1;
}
