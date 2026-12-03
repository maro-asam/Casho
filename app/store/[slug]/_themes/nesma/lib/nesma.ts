// What Casho Nesma adds on top of plain store data: color swatches from the
// colors' names and pre-written WhatsApp messages. Nothing here invents a
// claim about a product.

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

/** Sharing a piece with a friend: its name and link. */
export function shareMessage(productName: string, url: string, storeName: string) {
  return st("شوف ده من {0} ✨\n{1}\n{2}", storeName, productName, url);
}

export function joinMessage(storeName: string) {
  return st("السلام عليكم، عايز أعرف كل جديد {0} أول بأول.", storeName);
}

/** The whole wishlist, one line per piece. */
export function wishlistMessage(items: { name: string; url: string }[], storeName: string) {
  const lines = items.map((it, i) => `${i + 1}. ${it.name}\n${it.url}`);
  return st("دي قايمة المفضلة بتاعتي من {0} ✨\n\n{1}", storeName, lines.join("\n\n"));
}

// ─── Colors ──────────────────────────────────────────────────────────────────

/** Swatch paint for an option label: the color its name says, or null. */
export function swatchFill(label: string): string | null {
  return swatchColor(label);
}

// A scent, flavor, print or design sold through the "color" option.
const VARIETY = /(مشجر|مورد|منقوش|شوكول|فانيل|فراول|عود|مسك|ورد|لافندر|ياسمين|كراميل|بندق|مكسرات)(?!ي)|\b(floral|print|vanilla|chocolate|rose|lavender|jasmine|oud|musk)\b/i;

/** Values sold through the "color" option that aren't colors (scents, flavors,
 *  prints, anything nobody can paint) are picked from boxes, not dots. */
export const isVariety = (values: string[]) => values.length > 0 && (values.some((v) => VARIETY.test(v)) || !values.some((v) => swatchFill(v)));
