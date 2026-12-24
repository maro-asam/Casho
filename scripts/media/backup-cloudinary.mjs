// A full, independent backup of every file on Casho's Cloudinary account —
// the originals, not the f_auto copies — to a folder on this machine. Only
// reads from Cloudinary; never changes or deletes anything there.
//
//   inventory   lists every file through the Admin API (image, video, raw;
//               upload, private, authenticated) → <dir>/inventory.json
//   download    downloads each original into <dir>/files/…, checks its size
//               against Cloudinary's own record (and its MD5 when Cloudinary
//               gives one), records its SHA-256 → <dir>/files.jsonl. Resumes;
//               re-run to retry what failed (<dir>/failed.jsonl).
//   check       re-reads every file on disk and checks it against files.jsonl
//               and that every inventoried file is there. Run it on every copy
//               of the folder (external drive…) too.
//
//   node scripts/media/backup-cloudinary.mjs inventory [--dir media-backup]
//   node scripts/media/backup-cloudinary.mjs download [--concurrency 4] [--timeout 120]  (seconds per file)
//   node scripts/media/backup-cloudinary.mjs check
//
// Needs NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (env or .env).

import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import { cloudinary, eachLimit, option, readJsonl, retry } from "./io.mjs";
import { backupPath, md5, resourceId, sha256, summarize } from "./migration-lib.mjs";

const [command, ...args] = process.argv.slice(2);
const dir = path.resolve(option(args, "dir", "media-backup"));
const files = {
  inventory: path.join(dir, "inventory.json"),
  done: path.join(dir, "files.jsonl"),
  failed: path.join(dir, "failed.jsonl"),
  root: path.join(dir, "files"),
};

const RESOURCE_TYPES = ["image", "video", "raw"];
const DELIVERY_TYPES = ["upload", "private", "authenticated"];

function loadInventory() {
  if (!existsSync(files.inventory)) throw new Error(`No inventory: run "inventory" first (${files.inventory})`);
  const inv = JSON.parse(readFileSync(files.inventory, "utf8"));
  const { cloud } = cloudinary();
  if (inv.cloud !== cloud) throw new Error(`The inventory is for cloud "${inv.cloud}", not "${cloud}"`);
  return inv;
}

async function inventory() {
  const c = cloudinary();
  const resources = [];
  for (const rt of RESOURCE_TYPES) {
    for (const type of DELIVERY_TYPES) {
      let cursor;
      do {
        const page = await retry(() => c.api(`resources/${rt}/${type}`, { max_results: 500, next_cursor: cursor }));
        for (const r of page.resources ?? []) {
          resources.push({
            resource_type: r.resource_type ?? rt,
            type: r.type ?? type,
            public_id: r.public_id,
            format: r.format ?? null,
            version: r.version ?? null,
            bytes: r.bytes ?? null,
            etag: r.etag ?? null,
            secure_url: r.secure_url,
            created_at: r.created_at ?? null,
          });
        }
        cursor = page.next_cursor;
      } while (cursor);
    }
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(files.inventory, JSON.stringify({ cloud: c.cloud, listedAt: new Date().toISOString(), resources }, null, 1));
  console.table(summarize(resources));
  const total = resources.reduce((s, r) => s + (Number(r.bytes) || 0), 0);
  console.log(`${resources.length} file(s), ${(total / 1e9).toFixed(2)} GB in all. Inventory: ${files.inventory}`);
  const notPublic = resources.filter((r) => r.type !== "upload").length;
  if (notPublic) console.log(`! ${notPublic} file(s) are private/authenticated: "download" can't fetch them with a public link and lists them as failed.`);
}

async function download() {
  const c = cloudinary();
  const inv = loadInventory();
  const done = new Set(readJsonl(files.done).map((d) => d.id));
  const queue = inv.resources.filter((r) => !done.has(resourceId(r.resource_type, r.public_id) + `@${r.type}`));
  console.log(`${inv.resources.length} in the inventory, ${done.size} already saved, ${queue.length} to go.`);

  // Seconds one file may take; raise it on a slow line for the big videos.
  const timeoutMs = Math.max(30, Number(option(args, "timeout", "120")) || 120) * 1000;
  let saved = 0;
  let failed = 0;
  let bytes = 0;
  const started = Date.now();
  const tick = setInterval(() => console.log(`… ${saved + failed}/${queue.length} (${(bytes / 1e6).toFixed(1)} MB, ${failed} failed, ${((Date.now() - started) / 1000).toFixed(0)}s)`), 10_000);

  await eachLimit(
    queue,
    Math.max(1, Math.min(8, Number(option(args, "concurrency", "4")) || 4)),
    async (r) => {
      const id = resourceId(r.resource_type, r.public_id) + `@${r.type}`;
      const rel = backupPath(r);
      if (!rel) throw Object.assign(new Error("unsafe public id"), { permanent: true });
      if (r.type !== "upload") throw Object.assign(new Error(`${r.type} file: needs a signed link`), { permanent: true });

      const body = await retry(async () => {
        const res = await fetch(c.download(r.secure_url), { signal: AbortSignal.timeout(timeoutMs) });
        if (res.status === 404 || res.status === 410) throw Object.assign(new Error(`Cloudinary answers ${res.status}`), { permanent: true });
        if (!res.ok) throw new Error(`Cloudinary answers ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (r.bytes != null && buf.length !== Number(r.bytes)) throw new Error(`got ${buf.length} bytes, Cloudinary's record says ${r.bytes}`);
        if (r.etag && /^[0-9a-f]{32}$/i.test(r.etag) && md5(buf) !== r.etag.toLowerCase()) throw new Error("MD5 differs from Cloudinary's etag");
        return buf;
      });

      const out = path.join(files.root, rel);
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(`${out}.part`, body);
      renameSync(`${out}.part`, out);
      appendFileSync(files.done, JSON.stringify({ id, path: rel, bytes: body.length, sha256: sha256(body), md5: md5(body), url: r.secure_url, at: new Date().toISOString() }) + "\n");
      saved++;
      bytes += body.length;
    },
    (r, error) => {
      failed++;
      appendFileSync(files.failed, JSON.stringify({ id: resourceId(r.resource_type, r.public_id) + `@${r.type}`, url: r.secure_url, error: String(error.message ?? error), at: new Date().toISOString() }) + "\n");
    },
  );
  clearInterval(tick);
  console.log(`Saved ${saved}, failed ${failed} (${(bytes / 1e6).toFixed(1)} MB this run).`);
  if (failed) {
    console.log(`Failures: ${files.failed} — run "download" again to retry.`);
    process.exitCode = 1;
  }
}

async function check() {
  const inv = loadInventory();
  const records = new Map(readJsonl(files.done).map((d) => [d.id, d]));
  let ok = 0;
  let bytes = 0;
  const problems = [];
  for (const r of inv.resources) {
    const id = resourceId(r.resource_type, r.public_id) + `@${r.type}`;
    const rec = records.get(id);
    if (!rec) {
      problems.push(`not saved: ${id}`);
      continue;
    }
    const file = path.join(files.root, rec.path);
    if (!existsSync(file)) {
      problems.push(`missing on disk: ${rec.path}`);
      continue;
    }
    const body = readFileSync(file);
    if (body.length !== rec.bytes || sha256(body) !== rec.sha256) problems.push(`changed on disk: ${rec.path}`);
    else {
      ok++;
      bytes += body.length;
    }
  }
  console.log(`${ok}/${inv.resources.length} file(s) on disk match their SHA-256 (${(bytes / 1e9).toFixed(2)} GB).`);
  if (problems.length) {
    for (const p of problems.slice(0, 50)) console.error(`✗ ${p}`);
    if (problems.length > 50) console.error(`… and ${problems.length - 50} more`);
    process.exitCode = 1;
  } else console.log("✓ The backup is complete and intact.");
}

const commands = { inventory, download, check };
if (!commands[command]) {
  console.error("Usage: node scripts/media/backup-cloudinary.mjs <inventory|download|check> [--dir media-backup]");
  process.exit(1);
}
await commands[command]().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
