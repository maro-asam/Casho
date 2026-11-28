import { st } from "@/lib/i18n/storefront";

/** A WhatsApp chat link with the message typed in. */
export function waWith(href: string, text: string) {
  return `${href}?text=${encodeURIComponent(text)}`;
}

export function askAboutMessage(productName: string) {
  return st("السلام عليكم، عندي سؤال عن: {0}", productName);
}

export function startProjectMessage(storeName: string) {
  return st("السلام عليكم، عايز أبدأ مشروع مع {0}.", storeName);
}
