/**
 * Reading what a USB / Bluetooth barcode scanner typed.
 *
 * A scanner is a keyboard: it "presses" the keys of the code, then Enter. On a
 * computer whose keyboard is set to Arabic, those keys arrive as Arabic letters
 * ("ؤخحغ" instead of "copy"), and Arabic-Indic digits may come instead of 0-9.
 * The POS reads the physical key (`KeyboardEvent.code`, the same whatever the
 * layout) while a scan is coming in, and the server undoes the Arabic layout for
 * codes that reached a text field anyway.
 */

/** Physical key → [unshifted, shifted] on a US keyboard. */
const US_KEYS: Record<string, [string, string]> = {
  Backquote: ["`", "~"],
  Minus: ["-", "_"],
  Equal: ["=", "+"],
  BracketLeft: ["[", "{"],
  BracketRight: ["]", "}"],
  Backslash: ["\\", "|"],
  Semicolon: [";", ":"],
  Quote: ["'", '"'],
  Comma: [",", "<"],
  Period: [".", ">"],
  Slash: ["/", "?"],
  Space: [" ", " "],
  NumpadDecimal: [".", "."],
  NumpadDivide: ["/", "/"],
  NumpadMultiply: ["*", "*"],
  NumpadSubtract: ["-", "-"],
  NumpadAdd: ["+", "+"],
};
const SHIFTED_DIGITS = ")!@#$%^&*(";

/**
 * The character a key press stands for on a US keyboard, whatever layout the
 * computer is set to; null for keys that type nothing (Shift, F-keys, Enter…).
 */
export function usKeyChar(code: string, shiftKey: boolean): string | null {
  const letter = /^Key([A-Z])$/.exec(code);
  if (letter) return shiftKey ? letter[1] : letter[1].toLowerCase();
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (digit) return shiftKey && code.startsWith("Digit") ? SHIFTED_DIGITS[Number(digit[1])] : digit[1];
  const other = US_KEYS[code];
  return other ? other[shiftKey ? 1 : 0] : null;
}

/** Unshifted keys of the standard Arabic (101) layout → the US key under them. */
const ARABIC_LAYOUT: Record<string, string> = {
  ذ: "`",
  ض: "q", ص: "w", ث: "e", ق: "r", ف: "t", غ: "y", ع: "u", ه: "i", خ: "o", ح: "p", ج: "[", د: "]",
  ش: "a", س: "s", ي: "d", ب: "f", ل: "g", ا: "h", ت: "j", ن: "k", م: "l", ك: ";", ط: "'",
  ئ: "z", ء: "x", ؤ: "c", ر: "v", ى: "n", ة: "m", و: ",", ز: ".", ظ: "/",
};

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits → 0-9. */
export function latinDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** What the same keys would have typed on a US keyboard ("ؤخحغ" → "copy"); null when nothing changes. */
export function undoArabicLayout(value: string): string | null {
  if (!/[\u0600-\u06FF]/.test(value)) return null;
  // The B key types two letters (لا), so it goes first.
  const out = value.replace(/لا|ﻻ/g, "b").replace(/[\u0600-\u06FF]/g, (ch) => ARABIC_LAYOUT[ch] ?? ch);
  return /[\u0600-\u06FF]/.test(out) ? null : out;
}

/** Spaces, tabs and invisible characters a scanner (or a copy-paste) can add around a code. */
function clean(value: string) {
  return value.replace(/[\s\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]+/g, "");
}

/** Every reading of a scanned / typed code worth looking up, most literal first. At most 64 characters. */
export function scanCandidates(raw: string): string[] {
  const out = new Set<string>();
  const trimmed = raw.trim().slice(0, 64);
  if (!trimmed) return [];
  out.add(trimmed);
  const cleaned = latinDigits(clean(trimmed));
  if (cleaned) out.add(cleaned);
  const unArabic = undoArabicLayout(cleaned);
  if (unArabic) out.add(unArabic);
  return [...out];
}
