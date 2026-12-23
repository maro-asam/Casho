// Pure pieces of the Cloudinary → R2 move, shared by migrate-cloudinary.mjs and
// backup-cloudinary.mjs and tested in migration-lib.test.ts. No env, no I/O.

import { createHash } from "node:crypto";

import { SHARED_MEDIA_ROOTS } from "../../lib/media/keys.ts";

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const md5 = (bytes) => createHash("md5").update(bytes).digest("hex");

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole URLs of `cloud`, as stored (same stop characters as lib/cloudinary/assets.ts). */
export const cloudinaryUrlRe = (cloud) =>
  new RegExp(`https?://res\\.cloudinary\\.com/${escapeRe(cloud)}/(?:image|video|raw)/upload/[^\\s"'<>\\\\()?#]+`, "g");

/** Any Cloudinary URL at all, of any cloud (for the audit). */
export const ANY_CLOUDINARY = "res.cloudinary.com/";

/**
 * Where a stored URL goes on R2, or null when it isn't one of ours (not under
 * casho/) or is a shared sample-catalog photo. A plain upload keeps its path
 * (casho/uploads/products/x.jpg); a transformed one (f_auto…) gets the
 * transformation's hash in its name, its bytes being what that URL serves.
 * `publicId` / `extension` say which original it is (image and video ids carry
 * no extension; raw ids keep theirs).
 */
export function target(url) {
  const [, type, after] = url.match(/\/(image|video|raw)\/upload\/(.+)$/) ?? [];
  if (!after) return null;
  const segments = after.split("/");
  const start = segments.indexOf("casho");
  if (start === -1) return null;
  let publicPath;
  try {
    publicPath = decodeURIComponent(segments.slice(start).join("/"));
  } catch {
    return null;
  }
  if (publicPath.split("/").length < 3 || publicPath.split("/").some((p) => !p || p === "." || p === "..")) return null;
  if (SHARED_MEDIA_ROOTS.some((root) => publicPath.startsWith(root))) return null;

  const lastSlash = publicPath.lastIndexOf("/");
  const dot = publicPath.lastIndexOf(".");
  const extension = dot > lastSlash ? publicPath.slice(dot + 1).toLowerCase() : "";
  const publicId = type === "raw" || !extension ? publicPath : publicPath.slice(0, dot);

  const transformation = segments.slice(0, start).filter((s) => !/^v\d+$/.test(s)).join("/");
  if (!transformation) return { type, key: publicPath, transformed: false, publicId, extension };
  const hash = createHash("sha1").update(transformation).digest("hex").slice(0, 8);
  const key = dot > lastSlash ? `${publicPath.slice(0, dot)}~${hash}${publicPath.slice(dot)}` : `${publicPath}~${hash}`;
  return { type, key, transformed: true, publicId, extension };
}

/**
 * Whether a plain URL serves the original file byte for byte: Cloudinary
 * converts on delivery when the URL's extension isn't the stored format
 * (x.png uploaded, x.jpg asked → a JPEG), so only a matching (or absent)
 * extension is the original.
 */
export function servesOriginal(t, resource) {
  if (!t || t.transformed || !resource) return false;
  if (t.type === "raw") return true;
  const format = String(resource.format ?? "").toLowerCase();
  const same = (a, b) => a === b || (["jpg", "jpeg"].includes(a) && ["jpg", "jpeg"].includes(b));
  return !t.extension || !format || same(t.extension, format);
}

/** "image:casho/uploads/products/x" — how the backup inventory is keyed. */
export const resourceId = (type, publicId) => `${type}:${publicId}`;

/** The text a column's value holds, for searching (arrays joined by spaces, JSON as text). */
export const textOf = (kind, value) => (kind === "array" ? (value ?? []).join(" ") : kind === "json" ? JSON.stringify(value) : (value ?? ""));

/** The value with every mapped URL swapped (strings inside JSON and arrays too). */
export function swap(kind, value, map, re) {
  const one = (s) => s.replace(re, (url) => map.get(url) ?? url);
  const walk = (v) =>
    typeof v === "string" ? one(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  if (value == null) return value;
  return kind === "text" ? one(value) : walk(value);
}

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Columns Postgres can hold a URL in: text, varchar, text[], json, jsonb. */
export function urlColumnKind(dataType, udtName) {
  if (dataType === "text" || dataType === "character varying") return "text";
  if (dataType === "json" || dataType === "jsonb") return "json";
  if (dataType === "ARRAY" && (udtName === "_text" || udtName === "_varchar")) return "array";
  return null;
}

/** Where a backed-up file is saved locally: <type>/<publicId>[.<format>], no path tricks. */
export function backupPath(resource) {
  const id = String(resource.public_id ?? "");
  if (!id || id.split("/").some((p) => !p || p === "." || p === "..") || id.startsWith("/")) return null;
  const type = String(resource.resource_type ?? "");
  if (!["image", "video", "raw"].includes(type)) return null;
  const delivery = String(resource.type ?? "upload");
  const ext = type === "raw" || !resource.format ? "" : `.${resource.format}`;
  return `${delivery}/${type}/${id}${ext}`;
}

/** Totals per resource type, for a human summary. */
export function summarize(resources) {
  const by = new Map();
  for (const r of resources) {
    const k = `${r.resource_type}/${r.type ?? "upload"}`;
    const e = by.get(k) ?? { kind: k, files: 0, MB: 0 };
    e.files++;
    e.MB += (Number(r.bytes) || 0) / 1e6;
    by.set(k, e);
  }
  return [...by.values()].map((e) => ({ ...e, MB: Number(e.MB.toFixed(1)) }));
}
