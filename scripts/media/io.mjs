// Shared I/O for the media scripts: env, R2 signing, Cloudinary endpoints, files.
//
// Test-only overrides (never set them in production): R2_S3_ENDPOINT,
// CLOUDINARY_API_BASE and CLOUDINARY_DELIVERY_BASE point the scripts at local
// fakes. Stored URLs keep saying res.cloudinary.com either way: only where the
// script downloads from changes.

import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";

import { presignUrl } from "../../lib/media/sigv4.ts";
import { publicUrlFor } from "../../lib/media/keys.ts";

export const env = (name) => process.env[name]?.trim() || "";

export function need(...names) {
  const missing = names.filter((n) => !env(n));
  if (missing.length) {
    console.error(`Missing: ${missing.join(", ")}`);
    process.exit(1);
  }
}

export function r2() {
  need("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL");
  const accountId = env("R2_ACCOUNT_ID");
  const bucket = env("R2_BUCKET");
  const publicUrl = env("R2_PUBLIC_URL").replace(/\/+$/, "");
  const host = `${accountId}.r2.cloudflarestorage.com`;
  const endpoint = env("R2_S3_ENDPOINT").replace(/\/+$/, "");
  const sign = (method, key, headers = {}) => {
    const url = presignUrl({
      method,
      host,
      path: `/${bucket}/${key}`,
      headers,
      accessKeyId: env("R2_ACCESS_KEY_ID"),
      secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
      region: "auto",
      expiresIn: 900,
    });
    return endpoint ? endpoint + url.slice(`https://${host}`.length) : url;
  };
  return { bucket, publicUrl, sign, url: (key) => publicUrlFor(publicUrl, key) };
}

export function cloudinary() {
  need("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  const cloud = env("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  const delivery = env("CLOUDINARY_DELIVERY_BASE").replace(/\/+$/, "");
  const apiBase = (env("CLOUDINARY_API_BASE") || "https://api.cloudinary.com").replace(/\/+$/, "");
  return {
    cloud,
    /** Where to download a stored URL from (itself, outside tests). */
    download: (url) => (delivery ? url.replace(/^https?:\/\/res\.cloudinary\.com/, delivery) : url),
    /** Admin API GET, Basic auth with the account's key. */
    async api(path, params = {}) {
      need("CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET");
      const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== ""));
      const res = await fetch(`${apiBase}/v1_1/${cloud}/${path}?${query}`, {
        headers: { Authorization: `Basic ${Buffer.from(`${env("CLOUDINARY_API_KEY")}:${env("CLOUDINARY_API_SECRET")}`).toString("base64")}` },
        signal: AbortSignal.timeout(60_000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw Object.assign(new Error(`Cloudinary API ${res.status}: ${data?.error?.message ?? ""}`), { permanent: res.status < 500 && res.status !== 429 });
      return data;
    },
  };
}

export const readJsonl = (file) =>
  existsSync(file)
    ? readFileSync(file, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : [];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function retry(fn, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i >= tries || error.permanent) throw error;
      await sleep(1000 * 2 ** i);
    }
  }
}

/** Runs `fn` over `items`, `n` at a time. Errors go to `onError`, never stop the rest. */
export async function eachLimit(items, n, fn, onError) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(n, queue.length)) }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
        try {
          await fn(item);
        } catch (error) {
          await onError(item, error);
        }
      }
    }),
  );
}

export function option(args, name, fallback) {
  const at = args.indexOf(`--${name}`);
  return at !== -1 && args[at + 1] ? args[at + 1] : fallback;
}
export const flag = (args, name) => args.includes(`--${name}`);
