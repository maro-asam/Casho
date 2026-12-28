// The landing's live numbers: real merchants only (Casho's own demo stores
// and the onboarding sample catalog never count), rounded down, and a number
// shows only once it's big enough to help ("50 orders" would hurt more than it
// helps). Pure; the DB side is ./stats-server.ts.

export type LandingRawStats = {
  /** Stores owned by real merchants. */
  stores: number;
  /** Their products, sample catalog left out. */
  products: number;
  /** Their orders from real customers, canceled ones left out. */
  orders: number;
  /** Those orders' total, piasters. */
  salesPiasters: number;
};

export type LandingStatKey = keyof LandingRawStats;

/** The smallest number worth showing, per stat. */
export const STAT_THRESHOLDS: Record<LandingStatKey, number> = {
  stores: 100,
  products: 500,
  orders: 1000,
  salesPiasters: 1_000_000 * 100,
};

/** Rounded down to two leading digits: 115 → 110, 1757 → 1700, 38_940 → 38_000. */
export function roundDownForDisplay(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  const whole = Math.floor(n);
  if (whole < 100) return whole;
  const step = 10 ** (Math.floor(Math.log10(whole)) - 1);
  return Math.floor(whole / step) * step;
}

export type LandingStat = { key: LandingStatKey; value: number };

/** The stats worth showing, in display order, values rounded down (sales in pounds). */
export function landingStats(raw: LandingRawStats): LandingStat[] {
  const order: LandingStatKey[] = ["stores", "orders", "salesPiasters", "products"];
  return order
    .filter((key) => raw[key] >= STAT_THRESHOLDS[key])
    .map((key) => ({
      key,
      value: roundDownForDisplay(key === "salesPiasters" ? raw[key] / 100 : raw[key]),
    }));
}
