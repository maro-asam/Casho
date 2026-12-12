// Moves files already on Cloudinary to the R2 bucket, then points the DB at
// the copies. Run it only after uploads go to R2 (docs/media/r2.md).
//
// Steps, each safe to re-run and none touching Cloudinary:
//   scan     read-only: every Cloudinary URL of ours in the DB → <dir>/plan.json
//   copy     downloads each file as it's served today and uploads it to R2,
//            checking the size that landed. Only writes to R2; resumes where
//            it stopped (<dir>/copied.jsonl). Files Cloudinary no longer has
//            go to <dir>/failed.jsonl and keep their old URL.
//   rewrite  dry run: how many rows/columns would change. With --apply: swaps
//            each copied URL for its R2 URL, one row at a time, only if the
//            row still holds what was read, and writes the old value to
//            <dir>/backup-<time>.jsonl first.
//   restore  --backup <file> [--apply]: puts the old values back (only where
//            the row still holds the R2 URL that rewrite wrote).
//   verify   what's left on Cloudinary, and whether a sample of the R2 URLs
//            answer.
//
// The onboarding sample-catalog photos (casho/uploads/demo-kit/) stay on
// Cloudinary: the kit's code points at them, not only rows.
// Cloudinary keeps every file: close the account only once `verify` is clean
// and old links (emails, shared posts) have had time to fade.
//
//   node scripts/media/migrate-cloudinary.mjs scan [--dir media-migration]
//   node scripts/media/migrate-cloudinary.mjs copy [--concurrency 6]
//   node scripts/media/migrate-cloudinary.mjs rewrite [--apply]
//   node scripts/media/migrate-cloudinary.mjs restore --backup media-migration/backup-….jsonl [--apply]
//   node scripts/media/migrate-cloudinary.mjs verify
//
// Needs DATABASE_URL, NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and R2_* (env or .env).

import "dotenv/config";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

import { presignUrl } from "../../lib/media/sigv4.ts";
import { CACHE_FOREVER, SHARED_MEDIA_ROOTS, publicUrlFor } from "../../lib/media/keys.ts";
import { MEDIA_SOURCES } from "../../lib/media/sources.ts";

const [command, ...rest] = process.argv.slice(2);
const flag = (name) => rest.includes(`--${name}`);
const option = (name, fallback) => {
  const at = rest.indexOf(`--${name}`);
  return at !== -1 && rest[at + 1] ? rest[at + 1] : fallback;
};

const env = (name) => process.env[name]?.trim() || "";
const cloud = env("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
const r2 = {
  accountId: env("R2_ACCOUNT_ID"),
  accessKeyId: env("R2_ACCESS_KEY_ID"),
  secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
  bucket: env("R2_BUCKET"),
  publicUrl: env("R2_PUBLIC_URL").replace(/\/+$/, ""),
};
const dir = path.resolve(option("dir", "media-migration"));
const files = {
  plan: path.join(dir, "plan.json"),
  copied: path.join(dir, "copied.jsonl"),
  failed: path.join(dir, "failed.jsonl"),
};

function need(...names) {
  const missing = names.filter((n) => !env(n));
  if (missing.length) {
    console.error(`Missing: ${missing.join(", ")}`);
    process.exit(1);
  }
}

const readJsonl = (file) =>
  existsSync(file)
    ? readFileSync(file, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : [];

// ─── URLs ────────────────────────────────────────────────────────────────────

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whole URLs of our cloud, as stored (same stop characters as lib/cloudinary/assets.ts). */
const urlRe = () => new RegExp(`https?://res\\.cloudinary\\.com/${escapeRe(cloud)}/(?:image|video|raw)/upload/[^\\s"'<>\\\\()?#]+`, "g");

/**
 * Where a stored URL goes on R2, or null when it isn't one of ours (not under
 * casho/) or is a shared sample-catalog photo. A plain upload keeps its path
 * (casho/uploads/products/x.jpg); a transformed one (f_auto…) gets the
 * transformation's hash in its name, its bytes being what that URL serves.
 */
function target(url) {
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

  const transformation = segments.slice(0, start).filter((s) => !/^v\d+$/.test(s)).join("/");
  if (!transformation) return { type, key: publicPath, transformed: false };
  const hash = createHash("sha1").update(transformation).digest("hex").slice(0, 8);
  const dot = publicPath.lastIndexOf(".");
  const key = dot > publicPath.lastIndexOf("/") ? `${publicPath.slice(0, dot)}~${hash}${publicPath.slice(dot)}` : `${publicPath}~${hash}`;
  return { type, key, transformed: true };
}

// ─── DB ──────────────────────────────────────────────────────────────────────

function db() {
  need("DATABASE_URL");
  return new pg.Pool({ connectionString: env("DATABASE_URL"), max: 4 });
}

/** Every (table, column, kind) a URL can be saved in. */
const columns = () =>
  MEDIA_SOURCES.flatMap((s) => [
    ...(s.text ?? []).map((column) => ({ table: s.table, column, kind: "text" })),
    ...(s.arrays ?? []).map((column) => ({ table: s.table, column, kind: "array" })),
    ...(s.json ?? []).map((column) => ({ table: s.table, column, kind: "json" })),
  ]);

const asText = ({ column, kind }) =>
  kind === "array" ? `array_to_string("${column}", ' ')` : kind === "json" ? `"${column}"::text` : `"${column}"`;

/** Rows of one column that mention our cloud: [{ id, value }], value as pg returns it. */
async function rowsOf(pool, col) {
  const { rows } = await pool.query(
    `SELECT "id", "${col.column}" AS "value" FROM "${col.table}" WHERE ${asText(col)} LIKE $1`,
    [`%res.cloudinary.com/${cloud}/%`],
  );
  return rows;
}

const textOf = (col, value) => (col.kind === "array" ? (value ?? []).join(" ") : col.kind === "json" ? JSON.stringify(value) : (value ?? ""));

/** The value with every mapped URL swapped (strings inside JSON and arrays too). */
function swap(col, value, map) {
  const one = (s) => s.replace(urlRe(), (url) => map.get(url) ?? url);
  const walk = (v) =>
    typeof v === "string" ? one(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  if (value == null) return value;
  return col.kind === "text" ? one(value) : walk(value);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** UPDATE one cell only if it still holds `before`. Returns whether it changed. */
async function writeCell(pool, col, id, before, after) {
  const cast = col.kind === "json" ? "::jsonb" : col.kind === "array" ? "::text[]" : "";
  const enc = (v) => (col.kind === "json" ? JSON.stringify(v) : v);
  const { rowCount } = await pool.query(
    `UPDATE "${col.table}" SET "${col.column}" = $1${cast} WHERE "id" = $2 AND "${col.column}" IS NOT DISTINCT FROM $3${cast}`,
    [enc(after), id, enc(before)],
  );
  return rowCount === 1;
}

// ─── R2 ──────────────────────────────────────────────────────────────────────

function needR2() {
  need("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL");
}
const r2Sign = (method, key, headers = {}) =>
  presignUrl({
    method,
    host: `${r2.accountId}.r2.cloudflarestorage.com`,
    path: `/${r2.bucket}/${key}`,
    headers,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
    region: "auto",
    expiresIn: 900,
  });
const r2Url = (key) => publicUrlFor(r2.publicUrl, key);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function retry(fn, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i >= tries || error.permanent) throw error;
      await sleep(1000 * 2 ** i);
    }
  }
}

// ─── Commands ────────────────────────────────────────────────────────────────

async function scan() {
  need("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  const pool = db();
  const urls = new Map();
  const perColumn = [];
  let skipped = 0;
  try {
    for (const col of columns()) {
      const rows = await rowsOf(pool, col);
      let refs = 0;
      for (const row of rows) {
        for (const url of textOf(col, row.value).match(urlRe()) ?? []) {
          const t = target(url);
          if (!t) {
            skipped++;
            continue;
          }
          refs++;
          const entry = urls.get(url) ?? { url, ...t, refs: 0 };
          entry.refs++;
          urls.set(url, entry);
        }
      }
      if (rows.length) perColumn.push({ column: `${col.table}.${col.column}`, rows: rows.length, urls: refs });
    }
  } finally {
    await pool.end();
  }

  mkdirSync(dir, { recursive: true });
  const list = [...urls.values()];
  writeFileSync(files.plan, JSON.stringify({ cloud, scannedAt: new Date().toISOString(), urls: list }, null, 1));
  console.table(perColumn);
  console.log(`${list.length} distinct Cloudinary URL(s) to move (${new Set(list.map((u) => u.key)).size} files, ${list.filter((u) => u.transformed).length} transformed).`);
  console.log(`${skipped} reference(s) left alone (sample-catalog photos, or not under casho/).`);
  console.log(`Plan: ${files.plan}`);
}

async function copy() {
  need("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  needR2();
  if (!existsSync(files.plan)) throw new Error(`No plan: run "scan" first (${files.plan})`);
  const plan = JSON.parse(readFileSync(files.plan, "utf8"));
  if (plan.cloud !== cloud) throw new Error(`The plan is for cloud "${plan.cloud}", not "${cloud}"`);

  const done = new Map(readJsonl(files.copied).map((c) => [c.url, c]));
  const doneKeys = new Map([...done.values()].map((c) => [c.key, c]));
  const queue = plan.urls.filter((u) => !done.has(u.url));
  console.log(`${plan.urls.length} in the plan, ${done.size} already copied, ${queue.length} to go.`);

  let copied = 0;
  let failed = 0;
  let bytes = 0;
  const started = Date.now();

  async function one(entry) {
    // The same file under another URL (with/without a version) is already there.
    const twin = doneKeys.get(entry.key);
    if (twin) {
      appendFileSync(files.copied, JSON.stringify({ ...twin, url: entry.url, at: new Date().toISOString() }) + "\n");
      copied++;
      return;
    }

    const res = await retry(async () => {
      const r = await fetch(entry.url, { headers: entry.transformed ? { Accept: "image/webp,image/*;q=0.8,*/*;q=0.5" } : {}, signal: AbortSignal.timeout(60_000) });
      if (r.status === 404 || r.status === 410) throw Object.assign(new Error(`Cloudinary answers ${r.status}`), { permanent: true });
      if (!r.ok) throw new Error(`Cloudinary answers ${r.status}`);
      return r;
    });
    const body = Buffer.from(await res.arrayBuffer());
    const type = res.headers.get("content-type")?.split(";")[0].trim() || "application/octet-stream";
    const headers = { "content-type": type, "cache-control": CACHE_FOREVER };

    await retry(async () => {
      const put = await fetch(r2Sign("PUT", entry.key, { ...headers, "content-length": String(body.length) }), {
        method: "PUT",
        headers,
        body,
        signal: AbortSignal.timeout(120_000),
      });
      if (!put.ok) throw new Error(`R2 PUT ${put.status}: ${(await put.text()).slice(0, 200)}`);
      const head = await fetch(r2Sign("HEAD", entry.key), { method: "HEAD" });
      const size = Number(head.headers.get("content-length"));
      if (!head.ok || size !== body.length) throw new Error(`R2 holds ${size} bytes, expected ${body.length}`);
    });

    const record = { url: entry.url, key: entry.key, bytes: body.length, type, at: new Date().toISOString() };
    appendFileSync(files.copied, JSON.stringify(record) + "\n");
    doneKeys.set(entry.key, record);
    copied++;
    bytes += body.length;
  }

  const concurrency = Math.max(1, Math.min(16, Number(option("concurrency", "6")) || 6));
  const work = [...queue];
  const progress = setInterval(() => {
    const secs = (Date.now() - started) / 1000;
    console.log(`… ${copied + failed}/${queue.length} (${(bytes / 1e6).toFixed(1)} MB, ${(copied / secs).toFixed(1)}/s)`);
  }, 10_000);
  await Promise.all(
    Array.from({ length: Math.min(concurrency, work.length) }, async () => {
      for (let entry = work.shift(); entry; entry = work.shift()) {
        try {
          await one(entry);
        } catch (error) {
          failed++;
          appendFileSync(files.failed, JSON.stringify({ url: entry.url, key: entry.key, error: String(error.message ?? error), at: new Date().toISOString() }) + "\n");
        }
      }
    }),
  );
  clearInterval(progress);
  console.log(`Copied ${copied}, failed ${failed} (${(bytes / 1e6).toFixed(1)} MB this run).`);
  if (failed) console.log(`Failures: ${files.failed} — run "copy" again to retry; a file Cloudinary no longer has keeps its old (already broken) URL.`);
}

function copiedMap() {
  const map = new Map();
  for (const c of readJsonl(files.copied)) map.set(c.url, r2Url(c.key));
  if (!map.size) throw new Error(`Nothing copied yet: run "copy" first (${files.copied})`);
  return map;
}

async function rewrite() {
  need("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  needR2();
  const apply = flag("apply");
  const map = copiedMap();
  const backup = path.join(dir, `backup-${new Date().toISOString().replace(/[:.]/g, "-")}.jsonl`);
  const pool = db();
  const summary = [];
  try {
    for (const col of columns()) {
      let changed = 0;
      let raced = 0;
      for (const row of await rowsOf(pool, col)) {
        const after = swap(col, row.value, map);
        if (same(after, row.value)) continue;
        if (!apply) {
          changed++;
          continue;
        }
        appendFileSync(backup, JSON.stringify({ table: col.table, column: col.column, kind: col.kind, id: row.id, before: row.value, after }) + "\n");
        if (await writeCell(pool, col, row.id, row.value, after)) changed++;
        else raced++;
      }
      if (changed || raced) summary.push({ column: `${col.table}.${col.column}`, [apply ? "updated" : "would update"]: changed, ...(raced ? { "changed meanwhile (skipped)": raced } : {}) });
    }
  } finally {
    await pool.end();
  }
  console.table(summary);
  if (!apply) console.log(`Dry run with ${map.size} copied URL(s). Run again with --apply to write.`);
  else console.log(`Done. Old values: ${backup}\nUndo with: node scripts/media/migrate-cloudinary.mjs restore --backup ${path.relative(process.cwd(), backup)} --apply`);
}

async function restore() {
  const file = option("backup");
  if (!file || !existsSync(file)) throw new Error("Pass --backup <file> (written by rewrite --apply)");
  const apply = flag("apply");
  const lines = readJsonl(file).reverse();
  const pool = db();
  let restored = 0;
  let skipped = 0;
  try {
    for (const line of lines) {
      const col = { table: line.table, column: line.column, kind: line.kind };
      if (!columns().some((c) => c.table === col.table && c.column === col.column)) throw new Error(`Unknown column ${col.table}.${col.column}`);
      if (!apply) {
        restored++;
        continue;
      }
      if (await writeCell(pool, col, line.id, line.after, line.before)) restored++;
      else skipped++;
    }
  } finally {
    await pool.end();
  }
  console.log(apply ? `Restored ${restored}, skipped ${skipped} (changed since the rewrite).` : `Dry run: ${restored} cell(s) would be restored. Add --apply.`);
}

async function verify() {
  need("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  needR2();
  const pool = db();
  const left = [];
  const ours = [];
  try {
    for (const col of columns()) {
      let count = 0;
      for (const row of await rowsOf(pool, col)) {
        count += (textOf(col, row.value).match(urlRe()) ?? []).filter((u) => target(u)).length;
      }
      if (count) left.push({ column: `${col.table}.${col.column}`, "Cloudinary URLs left": count });
      const { rows } = await pool.query(`SELECT ${asText(col)} AS "text" FROM "${col.table}" WHERE ${asText(col)} LIKE $1 LIMIT 20`, [`%${r2.publicUrl}/casho/%`]);
      for (const row of rows) ours.push(...(row.text.match(new RegExp(`${escapeRe(r2.publicUrl)}/casho/[^\\s"'<>\\\\()?#]+`, "g")) ?? []));
    }
  } finally {
    await pool.end();
  }
  if (left.length) console.table(left);
  else console.log("✓ No Cloudinary URLs of ours left (sample-catalog photos aside).");

  const sample = [...new Set(ours)].sort(() => Math.random() - 0.5).slice(0, 40);
  let broken = 0;
  for (const url of sample) {
    const res = await fetch(url, { method: "HEAD" });
    if (!res.ok) {
      broken++;
      console.error(`✗ ${res.status} ${url}`);
    }
  }
  console.log(sample.length ? `${sample.length - broken}/${sample.length} sampled R2 URLs answer.` : "No R2 URLs in the DB yet.");
  if (broken) process.exitCode = 1;
}

const commands = { scan, copy, rewrite, restore, verify };
if (!commands[command]) {
  console.error("Usage: node scripts/media/migrate-cloudinary.mjs <scan|copy|rewrite|restore|verify> [--dir media-migration] [--apply]");
  process.exit(1);
}
await commands[command]().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
