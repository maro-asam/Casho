// A width cap with automatic format/quality for big uploaded images (home
// blocks, showcase screenshots), so they don't ship at full size.

import { keyFromPublicUrl } from "./keys";
import { r2PublicBase } from "./r2";

/** Cloudinary uploads: its own transformation. Other hosts pass through. */
export function resizeCloudinary(url: string, width: number) {
  const marker = "/image/upload/";
  const at = url.indexOf(marker);
  if (!url.startsWith("https://res.cloudinary.com/") || at === -1) return url;
  const rest = url.slice(at + marker.length);
  // Already transformed (first segment is a transformation like "w_800,c_fill").
  if (/^[a-z]{1,3}_[^/]*\//.test(rest)) return url;
  return `${url.slice(0, at + marker.length)}f_auto,q_auto,c_limit,w_${width}/${rest}`;
}

/**
 * Cloudinary → its transformation. Our R2 files → Cloudflare's image
 * transformations (/cdn-cgi/image/) when R2_IMAGE_RESIZING=on, which needs
 * Images → Transformations switched on for the bucket domain's zone; without
 * it they pass through unchanged. Every other URL passes through.
 */
export function resizeImage(url: string, width: number) {
  const cloudinary = resizeCloudinary(url, width);
  if (cloudinary !== url || process.env.R2_IMAGE_RESIZING?.trim() !== "on") return cloudinary;

  const base = r2PublicBase();
  const key = base ? keyFromPublicUrl(base, url) : null;
  // Vectors and animations stay as they are.
  if (!base || !key || /\.(svg|gif)$/i.test(key)) return url;
  return `${base}/cdn-cgi/image/width=${width},fit=scale-down,format=auto,quality=85/${url.slice(base.length + 1)}`;
}
