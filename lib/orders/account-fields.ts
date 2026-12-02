// ─────────────────────────────────────────────────────────────────────────────
//  Account fields — what a game/app top-up is sent to
//
//  A top-up store (the Arena theme) asks for the player's ID and, optionally,
//  their in-game name. They ride on the cart line's `selectedFeatures` next to
//  size / color, so they reach the order page, the invoice, the order emails
//  and order tracking (each labels the keys) with no extra column. Two
//  packages for two players are two cart lines.
// ─────────────────────────────────────────────────────────────────────────────

export const PLAYER_ID_KEY = "playerId";
export const PLAYER_NAME_KEY = "playerName";

// A design service (the Marsam theme) asks what goes on the design: the brand
// name and a line or two about the idea. Same ride, same labels everywhere.
export const BRAND_NAME_KEY = "brandName";
export const BRIEF_KEY = "brief";

// A gift (the Farha theme) can carry a card: who it's to, the message and who
// it's from. Same ride, same labels everywhere; the message runs longer.
export const GIFT_TO_KEY = "giftTo";
export const GIFT_FROM_KEY = "giftFrom";
export const GIFT_MESSAGE_KEY = "giftMessage";

const MAX_KEYS = 6;
const MAX_VALUE = 80;
/** The idea gets a few sentences; every other option stays short. */
export const MAX_BRIEF = 400;
/** A gift card's message: a few lines. */
export const MAX_GIFT_MESSAGE = 240;
const KEY_PATTERN = /^[A-Za-z][\w-]{0,31}$/;
// Control characters and bidi overrides would garble the merchant's order page.
const UNPRINTABLE = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;

/**
 * The options a shopper sends with an add-to-cart, cleaned: plain keys, short
 * trimmed text values, empty ones dropped. Null when nothing is left.
 */
export function cleanSelectedFeatures(input: unknown): Record<string, string> | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(input as Record<string, unknown>)) {
    if (Object.keys(out).length >= MAX_KEYS) break;
    if (typeof raw !== "string" || !KEY_PATTERN.test(key)) continue;
    const value = raw
      .replace(UNPRINTABLE, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, key === BRIEF_KEY ? MAX_BRIEF : key === GIFT_MESSAGE_KEY ? MAX_GIFT_MESSAGE : MAX_VALUE);
    if (value) out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** A player ID as games print them: letters, digits and a few separators, 3–40 long. */
export function isPlausiblePlayerId(value: string): boolean {
  return /^[\p{L}\p{N}_.#@:-]{3,40}$/u.test(value.trim());
}
