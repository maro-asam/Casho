// Where an upload lands in the R2 bucket and how it is served. Pure, no local
// imports (scripts/media/*.mjs load it too).

/** Uploads go to casho/uploads/<name> only, as they did on Cloudinary. */
const UPLOAD_FOLDER_RE = /^casho\/uploads\/[a-z0-9_-]+$/;
export const isUploadFolder = (folder: string) => UPLOAD_FOLDER_RE.test(folder);

/** The biggest file any upload field accepts (product files and big section art are 10 MB). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Keys are never reused, so a file never changes behind its URL: cache it for a year. */
export const CACHE_FOREVER = "public, max-age=31536000, immutable";

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/bmp": "bmp",
  "image/tiff": "tiff",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

/** The extension for an image type we take, or null for anything else. */
export function imageExtension(type: string): string | null {
  return IMAGE_EXTENSIONS[type.trim().toLowerCase()] ?? null;
}

/** The type an image is served with: lower-case, and JPEG under its one real name. */
export function imageContentType(type: string) {
  const clean = type.trim().toLowerCase();
  return clean === "image/jpg" || clean === "image/pjpeg" ? "image/jpeg" : clean;
}

/**
 * The onboarding sample catalogs' photos (scripts/demo-kits): every store that
 * starts from a sample catalog points at the same files, and the kit itself is
 * code, not a row — so no store "owns" them and deleting one must never take them.
 */
export const SHARED_MEDIA_ROOTS = ["casho/uploads/demo-kit/"];

/** A file's own type when it looks like one, else a plain download. */
export function fileContentType(type: string | undefined) {
  const clean = (type ?? "").trim().toLowerCase();
  return /^[a-z]+\/[a-z0-9][a-z0-9.+-]{0,100}$/.test(clean) ? clean : "application/octet-stream";
}

/** "Report 2026.PDF" → "pdf"; no usable extension → "bin". */
export function fileExtension(name: string | undefined) {
  return name?.match(/\.([a-z0-9]{1,10})$/i)?.[1].toLowerCase() ?? "bin";
}

/** A fresh, unguessable key in `folder`, e.g. casho/uploads/products/Xk3…9.webp. */
export function newUploadKey(folder: string, extension: string, randomId: string) {
  return `${folder}/${randomId}.${extension}`;
}

/** Product files download under their own name (and never render as a page on our domain). */
export function attachmentDisposition(name: string | undefined) {
  const base = (name ?? "").split(/[\\/]/).pop()?.trim().slice(0, 150) || "file";
  const ascii = base.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const utf8 = encodeURIComponent(base).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

const trimSlash = (base: string) => base.replace(/\/+$/, "");

/** The public URL of a key on the bucket's domain. */
export function publicUrlFor(publicBase: string, key: string) {
  return `${trimSlash(publicBase)}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

function decodeKey(path: string): string | null {
  try {
    const key = decodeURIComponent(path);
    return key && !key.split("/").some((part) => !part || part === "." || part === "..") ? key : null;
  } catch {
    return null;
  }
}

/** The key behind a public URL of ours, or null for any other URL. */
export function keyFromPublicUrl(publicBase: string, url: string): string | null {
  const prefix = `${trimSlash(publicBase)}/`;
  if (!url.startsWith(prefix)) return null;
  return decodeKey(url.slice(prefix.length).split(/[?#]/)[0]);
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Every distinct key under casho/ on our bucket mentioned in `text` (URL
 * columns, String[] joined by spaces, JSON as text, free text), the shared
 * sample-catalog photos left out.
 */
export function extractR2Keys(text: string, publicBase: string): string[] {
  const re = new RegExp(`${escapeRegExp(trimSlash(publicBase))}/(casho/[^\\s"'<>\\\\()?#]+)`, "g");
  const found = new Set<string>();
  for (const [, path] of text.matchAll(re)) {
    const key = decodeKey(path);
    if (key && key.split("/").length > 2 && !SHARED_MEDIA_ROOTS.some((root) => key.startsWith(root))) found.add(key);
  }
  return [...found];
}
