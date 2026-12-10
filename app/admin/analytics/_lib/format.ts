// Formatting + labels for the Analytics Center (the admin's language, Cairo time).
import { CHANNEL_LABELS, type Channel } from "@/lib/analytics/channel";
import { KNOWN_EVENTS } from "@/lib/analytics/constants";
import { currentLocale, lazyIntl, tr } from "@/lib/i18n/dashboard";

const nf = lazyIntl.number();
const nf1 = lazyIntl.number({ maximumFractionDigits: 1 });
const compact = lazyIntl.number({ notation: "compact", maximumFractionDigits: 1 });
const pct0 = lazyIntl.number({ style: "percent", maximumFractionDigits: 0 });
const pct1 = lazyIntl.number({ style: "percent", maximumFractionDigits: 1 });
const money = lazyIntl.number({ style: "currency", currency: "EGP", maximumFractionDigits: 0 });
const timeFmt = lazyIntl.date({ hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });
const dateTimeFmt = lazyIntl.date({ dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });
const rangeDate = lazyIntl.date({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const fmtNum = (n: number) => nf.format(Math.round(n));
export const fmtDec = (n: number | null) => (n === null ? "—" : nf1.format(n));
export const fmtCompact = (n: number) => (Math.abs(n) >= 10_000 ? compact.format(n) : nf.format(Math.round(n)));
/** Fractions → "٤٥٪" (one decimal under 10 %). */
export const fmtPct = (r: number | null) => (r === null ? "—" : Math.abs(r) < 0.1 && r !== 0 ? pct1.format(r) : pct0.format(r));
/** Piasters → "١٬٢٣٤ ج.م." */
export const fmtMoney = (piasters: number) => money.format(Math.round(piasters) / 100);
export const fmtTime = (iso: string | Date) => timeFmt.format(new Date(iso));
export const fmtDateTime = (iso: string | Date) => dateTimeFmt.format(new Date(iso));

/** ms → "٢ د ٥ ث" / "٤٥ ث" / "١ س ٣ د". */
export function fmtDuration(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return "—";
  const s = Math.round(ms / 1000);
  if (s < 60) return tr("{0} ث", nf.format(s));
  const m = Math.floor(s / 60);
  if (m < 60) return tr("{0} د {1} ث", nf.format(m), nf.format(s % 60));
  return tr("{0} س {1} د", nf.format(Math.floor(m / 60)), nf.format(m % 60));
}

/** "منذ ٣ د" — for live sessions. */
export function fmtSince(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return tr("{0} ث", nf.format(s));
  const m = Math.floor(s / 60);
  if (m < 60) return tr("{0} د", nf.format(m));
  return tr("{0} س {1} د", nf.format(Math.floor(m / 60)), nf.format(m % 60));
}

export function fmtRangeKeys(fromKey: string, toKey: string) {
  const f = rangeDate.format(new Date(`${fromKey}T00:00:00Z`));
  if (fromKey === toKey) return f;
  return `${f} – ${rangeDate.format(new Date(`${toKey}T00:00:00Z`))}`;
}

export const channelLabel = (c: string | null) => (c ? (CHANNEL_LABELS[c as Channel] ?? c) : "—");

export const DEVICE_LABELS: Record<string, string> = { get desktop() { return tr("كمبيوتر"); }, get tablet() { return tr("تابلت"); }, get mobile() { return tr("موبايل"); } };
export const deviceLabel = (d: string | null) => (d ? (DEVICE_LABELS[d] ?? d) : "—");

export const SCOPE_LABELS: Record<string, string> = { get MARKETING() { return tr("موقع كاشو"); }, get APP() { return tr("لوحة التاجر"); }, get STOREFRONT() { return tr("متجر"); } };

export const eventLabel = (name: string) => KNOWN_EVENTS[name as keyof typeof KNOWN_EVENTS] ?? name;

// One DisplayNames per language: the panel shows names in the admin's language.
const displayNames = new Map<string, Intl.DisplayNames>();
function displayName(type: "region" | "language", code: string) {
  const key = `${currentLocale()}:${type}`;
  let names = displayNames.get(key);
  if (!names) displayNames.set(key, (names = new Intl.DisplayNames([currentLocale()], { type })));
  return names.of(code) ?? code;
}

export function countryName(code: string | null) {
  if (!code) return tr("غير معروف");
  try {
    return displayName("region", code);
  } catch {
    return code;
  }
}

export function languageName(code: string | null) {
  if (!code) return tr("غير معروف");
  try {
    return displayName("language", code);
  } catch {
    return code;
  }
}

/** 🇪🇬 from "EG" (regional indicator letters). */
export function flagOf(code: string | null) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Path shown in tables: "/" as "الرئيسية /". */
export const pathLabel = (p: string | null) => (p === null ? "—" : p === "/" ? tr("/ (الرئيسية)") : p);
