// Cloudflare R2: Casho's media bucket (images merchants upload, product files,
// transfer screenshots). Talks to R2's S3 API with presigned URLs only, so no
// SDK: the browser gets one for its upload, the server signs its own.
//
// Two switches, both env:
//   R2_*            the bucket and its keys. Enough for deleted stores' files
//                   on R2 to be cleaned up and for the scripts to work.
//   MEDIA_STORAGE   "r2" sends new uploads there. Anything else (or a missing
//                   R2_* value) keeps them on Cloudinary, as before.
// Files already saved keep the URL they were saved with: Cloudinary ones stay
// on Cloudinary until scripts/media/migrate-cloudinary.mjs moves them.

import { randomBytes } from "node:crypto";

import { presignUrl } from "./sigv4";
import { publicUrlFor } from "./keys";

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** The bucket's public domain, e.g. https://media.example.com (no trailing slash). */
  publicUrl: string;
};

export function r2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl?.startsWith("https://")) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

/** Where new uploads go. R2 only when it's switched on and fully configured. */
export function mediaStorage(): "r2" | "cloudinary" {
  return process.env.MEDIA_STORAGE?.trim().toLowerCase() === "r2" && r2Config() ? "r2" : "cloudinary";
}

/** The public URL R2 files are served from, when R2 is configured. */
export function r2PublicBase(): string | null {
  return r2Config()?.publicUrl ?? null;
}

export const r2PublicUrl = (config: R2Config, key: string) => publicUrlFor(config.publicUrl, key);

/** 20 random URL-safe characters for a new key. */
export const randomKeyId = () => randomBytes(15).toString("base64url");

/** A presigned request on one object. Every header given must be sent as is. */
export function presignR2(
  config: R2Config,
  method: "GET" | "PUT" | "HEAD" | "DELETE",
  key: string,
  headers: Record<string, string> = {},
  expiresIn = 600,
) {
  return presignUrl({
    method,
    host: `${config.accountId}.r2.cloudflarestorage.com`,
    path: `/${config.bucket}/${key}`,
    headers,
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    region: "auto",
    expiresIn,
  });
}

/** Uploads from the server. `headers` must hold content-type (and may hold cache-control…). */
export async function putR2Object(config: R2Config, key: string, body: Blob | Uint8Array, headers: Record<string, string>) {
  const bytes = body instanceof Blob ? new Uint8Array(await body.arrayBuffer()) : new Uint8Array(body);
  const signed = { ...headers, "content-length": String(bytes.byteLength) };
  const response = await fetch(presignR2(config, "PUT", key, signed), {
    method: "PUT",
    headers: Object.fromEntries(Object.entries(signed).filter(([name]) => name !== "content-length")),
    body: bytes,
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`R2 upload failed: HTTP ${response.status} ${(await response.text().catch(() => "")).slice(0, 200)}`);
}

/** Deletes one object. A key that isn't there counts as deleted (R2 answers 204 either way). */
export async function deleteR2Object(config: R2Config, key: string) {
  const response = await fetch(presignR2(config, "DELETE", key), { method: "DELETE", signal: AbortSignal.timeout(20_000) });
  if (!response.ok && response.status !== 404) throw new Error(`R2 delete failed: HTTP ${response.status}`);
}
