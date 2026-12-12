// Checks the R2 setup end to end before uploads are switched to it
// (MEDIA_STORAGE=r2): the keys can write, the bucket refuses a file bigger
// than its signed size, the public domain serves the file with the right
// headers, the browser origins pass CORS, and (if R2_IMAGE_RESIZING=on)
// Cloudflare resizes. Leaves nothing behind.
//
//   npm run check:r2                     # origins: APP_URL's (https://app.casho.store)
//   npm run check:r2 -- --origin http://app.localhost:3000
//
// Reads R2_* from the environment or .env.

import "dotenv/config";
import { randomBytes } from "node:crypto";

import { presignUrl } from "../../lib/media/sigv4.ts";
import { CACHE_FOREVER, publicUrlFor } from "../../lib/media/keys.ts";

const env = (name) => process.env[name]?.trim() || "";
const config = {
  accountId: env("R2_ACCOUNT_ID"),
  accessKeyId: env("R2_ACCESS_KEY_ID"),
  secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
  bucket: env("R2_BUCKET"),
  publicUrl: env("R2_PUBLIC_URL").replace(/\/+$/, ""),
};

const missing = Object.entries({
  R2_ACCOUNT_ID: config.accountId,
  R2_ACCESS_KEY_ID: config.accessKeyId,
  R2_SECRET_ACCESS_KEY: config.secretAccessKey,
  R2_BUCKET: config.bucket,
  R2_PUBLIC_URL: config.publicUrl,
}).filter(([, v]) => !v);
if (missing.length) {
  console.error(`✗ Missing: ${missing.map(([k]) => k).join(", ")}`);
  process.exit(1);
}
if (!config.publicUrl.startsWith("https://")) {
  console.error("✗ R2_PUBLIC_URL must start with https://");
  process.exit(1);
}

const args = process.argv.slice(2);
const origins = [new URL(env("APP_URL") || "https://app.casho.store").origin];
for (let i = 0; i < args.length; i++) if (args[i] === "--origin" && args[i + 1]) origins.push(new URL(args[++i]).origin);

const host = `${config.accountId}.r2.cloudflarestorage.com`;
const sign = (method, key, headers = {}) =>
  presignUrl({ method, host, path: `/${config.bucket}/${key}`, headers, accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey, region: "auto", expiresIn: 600 });

// A 1×1 PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const key = `casho/uploads/_check/${randomBytes(9).toString("base64url")}.png`;
const headers = { "content-type": "image/png", "cache-control": CACHE_FOREVER };

let failed = 0;
const ok = (msg) => console.log(`✓ ${msg}`);
const bad = (msg) => {
  failed++;
  console.error(`✗ ${msg}`);
};
const warn = (msg) => console.warn(`! ${msg}`);

try {
  // 1. Upload, signed exactly like the browser's (type, caching, size).
  const put = await fetch(sign("PUT", key, { ...headers, "content-length": String(PNG.length) }), { method: "PUT", headers, body: PNG });
  if (put.ok) ok(`upload to bucket "${config.bucket}"`);
  else {
    bad(`upload refused: HTTP ${put.status} ${(await put.text()).slice(0, 300)}`);
    console.error("  The API token needs Object Read & Write on this bucket; check R2_ACCOUNT_ID / R2_BUCKET.");
    process.exit(1);
  }

  // 2. The signed size is enforced: one byte more must be refused.
  const bigger = Buffer.concat([PNG, Buffer.from([0])]);
  const sizeKey = `${key}.size`;
  const over = await fetch(sign("PUT", sizeKey, { ...headers, "content-length": String(PNG.length) }), { method: "PUT", headers, body: bigger });
  if (over.status === 403) ok("a file bigger than signed is refused");
  else {
    warn(`a file bigger than signed was accepted (HTTP ${over.status}): the upload size limit isn't enforced by R2`);
    await fetch(sign("DELETE", sizeKey), { method: "DELETE" });
  }

  // 3. Served from the public domain, bytes and headers intact.
  const url = publicUrlFor(config.publicUrl, key);
  const get = await fetch(url);
  const body = Buffer.from(await get.arrayBuffer());
  if (!get.ok) bad(`public URL answers HTTP ${get.status}: ${url}\n  Connect the custom domain to the bucket (R2 → bucket → Settings → Custom Domains).`);
  else if (!body.equals(PNG)) bad("public URL serves different bytes");
  else ok(`served at ${url}`);
  if (get.ok) {
    const type = get.headers.get("content-type");
    const cache = get.headers.get("cache-control");
    if (type === "image/png") ok("content-type kept");
    else bad(`content-type is "${type}"`);
    if (cache?.includes("max-age=31536000")) ok("cache-control kept (1 year)");
    else warn(`cache-control is "${cache}"`);
    if (new URL(config.publicUrl).hostname.endsWith(".r2.dev")) warn("r2.dev is rate-limited and uncached: use a custom domain in production");
    else if (!get.headers.get("cf-cache-status")) warn("no cf-cache-status header: is the domain proxied by Cloudflare?");
  }

  // 4. CORS: the browser PUTs straight to the bucket from the dashboard.
  for (const origin of origins) {
    const pre = await fetch(sign("PUT", key, { ...headers, "content-length": String(PNG.length) }), {
      method: "OPTIONS",
      headers: { Origin: origin, "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "cache-control,content-disposition,content-type" },
    });
    const allowed = pre.headers.get("access-control-allow-origin");
    if (pre.ok && (allowed === origin || allowed === "*")) ok(`CORS allows uploads from ${origin}`);
    else bad(`CORS refuses ${origin} (HTTP ${pre.status}, allow-origin: ${allowed ?? "none"}) — add the bucket's CORS policy from docs/media/r2.md`);
  }

  // 5. Resizing, when it's switched on.
  if (env("R2_IMAGE_RESIZING") === "on") {
    const resized = await fetch(`${config.publicUrl}/cdn-cgi/image/width=1,format=auto/${key}`, { headers: { Accept: "image/webp,image/*" } });
    if (resized.ok && resized.headers.get("content-type")?.startsWith("image/")) ok("Cloudflare image resizing works");
    else bad(`R2_IMAGE_RESIZING=on but /cdn-cgi/image/ answers HTTP ${resized.status} — enable Images → Transformations on the zone, or unset R2_IMAGE_RESIZING`);
  }
} finally {
  const del = await fetch(sign("DELETE", key), { method: "DELETE" });
  if (del.ok) ok("test file deleted");
  else bad(`deleting the test file failed: HTTP ${del.status} (key ${key})`);
}

if (failed) {
  console.error(`\n${failed} problem(s). Keep MEDIA_STORAGE unset until they're fixed.`);
  process.exit(1);
}
console.log("\nAll good: set MEDIA_STORAGE=r2 (Vercel → Settings → Environment Variables) and redeploy.");
