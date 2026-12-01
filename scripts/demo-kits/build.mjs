// Builds a sample catalog's photos (photos.mjs): downloads each one from Burst
// at full size, crops it, uploads it to Cloudinary under
// casho/uploads/demo-kit/<kit>/ and writes lib/demo-data/media/<kit>.json
// (key → URL), which lib/demo-data/kits.ts reads.
//
//   node scripts/demo-kits/build.mjs fashion              crop + upload, write the JSON
//   node scripts/demo-kits/build.mjs fashion --no-upload  crop only, plus a contact sheet
//   --only hoodie-set-1,cat-men    a few keys (merged into the existing JSON)
//   --out <dir>                    where the crops go (default: $TMPDIR/demo-kit-<kit>)
//
// The demo-kit folder is shared by every store that starts from a sample
// catalog: lib/cloudinary/assets.ts keeps store deletion away from it.

import "dotenv/config";
import os from "node:os";
import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { KIT_PHOTOS } from "./photos.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const KIT = argv[0];
const photos = KIT_PHOTOS[KIT];
if (!photos) throw new Error(`Unknown kit "${KIT}". Kits: ${Object.keys(KIT_PHOTOS).join(", ")}`);
const OUT = opt("--out") ?? path.join(os.tmpdir(), `demo-kit-${KIT}`);
const ONLY = opt("--only")?.split(",");
const UPLOAD = !argv.includes("--no-upload");

const SIZES = {
  product: [1400, 1400],
  square: [1000, 1000],
  wide: [2400, 1200],
  tall: [1080, 1440],
};

/** The largest box of the target ratio around the focal point, `zoom` times tighter, kept inside the photo. */
function cropBox(width, height, [tw, th], [fx, fy], zoom) {
  const ratio = tw / th;
  let w = width;
  let h = w / ratio;
  if (h > height) {
    h = height;
    w = h * ratio;
  }
  w /= zoom;
  h /= zoom;
  const left = Math.min(Math.max(fx * width - w / 2, 0), width - w);
  const top = Math.min(Math.max(fy * height - h / 2, 0), height - h);
  return { left: Math.round(left), top: Math.round(top), width: Math.round(w), height: Math.round(h) };
}

const originals = new Map();
async function original(slug) {
  if (!originals.has(slug)) {
    originals.set(
      slug,
      (async () => {
        const res = await fetch(`https://burst.shopifycdn.com/photos/${slug}.jpg?width=4000&exif=0&iptc=0`, {
          headers: { "user-agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(90_000),
        });
        const type = res.headers.get("content-type") ?? "";
        if (!res.ok || !type.startsWith("image/")) throw new Error(`${slug}: HTTP ${res.status} ${type}`);
        return Buffer.from(await res.arrayBuffer());
      })(),
    );
  }
  return originals.get(slug);
}

async function crop(key, [slug, kind, focal = [0.5, 0.5], zoom = 1]) {
  const size = SIZES[kind];
  if (!size) throw new Error(`${key}: unknown crop "${kind}"`);
  const input = await original(slug);
  const { width, height } = await sharp(input).metadata();
  const box = cropBox(width, height, size, focal, zoom);
  const file = path.join(OUT, `${key}.jpg`);
  await sharp(input).extract(box).resize(size[0], size[1]).jpeg({ quality: 84, mozjpeg: true }).toFile(file);
  return file;
}

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
const run = Date.now().toString(36);

async function upload(file, key) {
  const fd = new FormData();
  fd.append("file", new Blob([await readFile(file)], { type: "image/jpeg" }), `${key}.jpg`);
  fd.append("upload_preset", preset);
  fd.append("folder", `casho/uploads/demo-kit/${KIT}`);
  fd.append("public_id", `${key}-${run}`);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: fd, signal: AbortSignal.timeout(90_000) });
  const data = await res.json().catch(() => null);
  if (!res.ok || typeof data?.secure_url !== "string") throw new Error(`${key}: ${data?.error?.message ?? res.status}`);
  return data.secure_url.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
}

/** Every crop side by side, to look at before uploading. */
async function contactSheet(files, out) {
  const tile = 260;
  const cols = 8;
  const tiles = await Promise.all(
    files.map(async ([key, file], i) => ({
      input: await sharp(file).resize(tile, tile, { fit: "contain", background: "#ffffff" }).toBuffer(),
      left: (i % cols) * (tile + 4),
      top: Math.floor(i / cols) * (tile + 4),
      key,
    })),
  );
  await sharp({ create: { width: cols * (tile + 4), height: Math.ceil(files.length / cols) * (tile + 4), channels: 3, background: "#ffffff" } })
    .composite(tiles)
    .jpeg({ quality: 78 })
    .toFile(out);
}

await mkdir(OUT, { recursive: true });
if (UPLOAD && (!cloud || !preset)) throw new Error("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME / _UPLOAD_PRESET missing");

const manifestPath = path.join(root, "lib/demo-data/media", `${KIT}.json`);
const manifest = JSON.parse(await readFile(manifestPath, "utf8").catch(() => "{}"));
const entries = Object.entries(photos).filter(([key]) => !ONLY || ONLY.includes(key));
const done = [];

for (const [key, spec] of entries) {
  const file = await crop(key, spec);
  done.push([key, file]);
  if (UPLOAD) {
    manifest[key] = await upload(file, key);
    console.log(`↑ ${key}`);
  } else {
    console.log(`✓ ${key}`);
  }
}

if (UPLOAD) {
  await mkdir(path.dirname(manifestPath), { recursive: true });
  const sorted = Object.fromEntries(Object.keys(photos).filter((k) => manifest[k]).map((k) => [k, manifest[k]]));
  await writeFile(manifestPath, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`wrote ${path.relative(root, manifestPath)} (${Object.keys(sorted).length} photos)`);
} else {
  const sheet = path.join(OUT, "_sheet.jpg");
  await contactSheet(done, sheet);
  console.log(`crops in ${OUT}, contact sheet ${sheet}`);
}
