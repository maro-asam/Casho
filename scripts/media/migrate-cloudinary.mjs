// Moves files already on Cloudinary to the R2 bucket, then points the DB at
// the copies. Run it only after uploads go to R2 and a full backup exists
// (scripts/media/backup-cloudinary.mjs; docs/media/r2.md).
//
// Copy first, change the DB last, delete nothing:
//   audit    read-only: every text/JSON/array column of the DB, listed in
//            lib/media/sources.ts or not, that holds a Cloudinary URL.
//   scan     read-only: every Cloudinary URL of ours in the listed columns
//            → <dir>/plan.json
//   copy     downloads each file as it's served today and uploads it to R2
//            under a key no other file has: a key already there is never
//            overwritten (If-None-Match), only accepted when it holds the
//            same bytes. Each upload is read back from the bucket and its
//            SHA-256 compared; a plain URL that serves the original must also
//            match the backup (--backup media-backup) byte for byte.
//            Resumes (<dir>/copied.jsonl); failures go to <dir>/failed.jsonl.
//   rewrite  dry run: what would change. With --apply --confirm-db-backup:
//            checks every R2 copy it will point at is in the bucket, then
//            swaps URLs one cell at a time, only if the cell still holds what
//            was read, writing the old value to <dir>/backup-<time>.jsonl first.
//   restore  --backup <file> [--apply]: puts the old values back (only where
//            the cell still holds what rewrite wrote).
//   verify   every copy is in the bucket with its SHA-256 (--deep re-reads
//            the bytes), every R2 URL in the DB answers on the public domain,
//            and what's left on Cloudinary. Exits 1 on any problem.
//
// The onboarding sample-catalog photos (casho/uploads/demo-kit/) stay on
// Cloudinary: the kit's code points at them, not only rows.
//
//   node scripts/media/migrate-cloudinary.mjs audit
//   node scripts/media/migrate-cloudinary.mjs scan [--dir media-migration]
//   node scripts/media/migrate-cloudinary.mjs copy [--concurrency 6] [--backup media-backup]
//   node scripts/media/migrate-cloudinary.mjs rewrite [--apply --confirm-db-backup]
//   node scripts/media/migrate-cloudinary.mjs restore --backup-file media-migration/backup-….jsonl [--apply]
//   node scripts/media/migrate-cloudinary.mjs verify [--deep]
//
// Needs DATABASE_URL, NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and R2_* (env or .env).

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

import { CACHE_FOREVER, attachmentDisposition } from "../../lib/media/keys.ts";
import { MEDIA_SOURCES } from "../../lib/media/sources.ts";
import { cloudinary, eachLimit, env, flag, need, option, r2, readJsonl, retry } from "./io.mjs";
import { ANY_CLOUDINARY, cloudinaryUrlRe, resourceId, same, servesOriginal, sha256, swap, target, textOf, urlColumnKind } from "./migration-lib.mjs";

const [command, ...args] = process.argv.slice(2);
const dir = path.resolve(option(args, "dir", "media-migration"));
const files = {
  plan: path.join(dir, "plan.json"),
  copied: path.join(dir, "copied.jsonl"),
  failed: path.join(dir, "failed.jsonl"),
};

// ─── DB ──────────────────────────────────────────────────────────────────────

function db() {
  need("DATABASE_URL");
  return new pg.Pool({ connectionString: env("DATABASE_URL"), max: 4 });
}

/** Every (table, column, kind) lib/media/sources.ts says a URL can be saved in. */
const columns = () =>
  MEDIA_SOURCES.flatMap((s) => [
    ...(s.text ?? []).map((column) => ({ table: s.table, column, kind: "text" })),
    ...(s.arrays ?? []).map((column) => ({ table: s.table, column, kind: "array" })),
    ...(s.json ?? []).map((column) => ({ table: s.table, column, kind: "json" })),
  ]);
const listed = (table, column) => columns().some((c) => c.table === table && c.column === column);

const asText = ({ column, kind }) =>
  kind === "array" ? `array_to_string("${column}", ' ')` : kind === "json" ? `"${column}"::text` : `"${column}"`;

/** Rows of one column whose text contains `fragment`: [{ id, value }], value as pg returns it. */
async function rowsWith(pool, col, fragment) {
  const { rows } = await pool.query(`SELECT "id", "${col.column}" AS "value" FROM "${col.table}" WHERE ${asText(col)} LIKE $1`, [`%${fragment}%`]);
  return rows;
}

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

/** What the bucket holds at `key`: null, or { bytes, sha256 } from its metadata. */
async function headObject(bucket, key) {
  const res = await retry(async () => {
    // identity: R2 gzips some types (SVG) on the fly and then drops content-length.
    const r = await fetch(bucket.sign("HEAD", key), { method: "HEAD", headers: { "accept-encoding": "identity" }, signal: AbortSignal.timeout(30_000) });
    if (r.status >= 500) throw new Error(`R2 HEAD ${r.status}`);
    return r;
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`R2 HEAD ${res.status}`);
  return { bytes: Number(res.headers.get("content-length")), sha256: res.headers.get("x-amz-meta-sha256") };
}

async function readObject(bucket, key) {
  return retry(async () => {
    const res = await fetch(bucket.sign("GET", key), { headers: { "accept-encoding": "identity" }, signal: AbortSignal.timeout(120_000) });
    if (res.status === 404) throw Object.assign(new Error("R2 GET 404"), { permanent: true });
    if (!res.ok) throw new Error(`R2 GET ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  });
}

// ─── Commands ────────────────────────────────────────────────────────────────

/** Every URL-capable column in the DB that holds a Cloudinary URL, listed or not. */
async function auditColumns(pool) {
  const { rows } = await pool.query(
    `SELECT table_name AS "table", column_name AS "column", data_type, udt_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name <> '_prisma_migrations' ORDER BY table_name, column_name`,
  );
  const cloud = env("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
  const found = [];
  for (const r of rows) {
    const kind = urlColumnKind(r.data_type, r.udt_name);
    if (!kind) continue;
    const col = { table: r.table, column: r.column, kind };
    const { rows: [counts] } = await pool.query(
      `SELECT count(*) FILTER (WHERE ${asText(col)} LIKE $1)::int AS "any", count(*) FILTER (WHERE ${asText(col)} LIKE $2)::int AS "ours" FROM "${r.table}"`,
      [`%${ANY_CLOUDINARY}%`, `%res.cloudinary.com/${cloud}/%`],
    );
    if (counts.any) found.push({ column: `${r.table}.${r.column}`, rows: counts.any, "our cloud": counts.ours, listed: listed(r.table, r.column) });
  }
  return found;
}

async function audit() {
  cloudinary();
  const pool = db();
  try {
    const found = await auditColumns(pool);
    if (found.length) console.table(found);
    const unlisted = found.filter((f) => !f.listed && f["our cloud"]);
    if (unlisted.length) {
      console.log(`✗ ${unlisted.length} column(s) hold our Cloudinary URLs but aren't in lib/media/sources.ts: the move would leave them on Cloudinary. Add them before "scan".`);
      process.exitCode = 1;
    } else console.log("✓ Every column holding our Cloudinary URLs is in lib/media/sources.ts.");
  } finally {
    await pool.end();
  }
}

async function scan() {
  const { cloud } = cloudinary();
  const re = () => cloudinaryUrlRe(cloud);
  const pool = db();
  const urls = new Map();
  const perColumn = [];
  let skipped = 0;
  try {
    for (const col of columns()) {
      const rows = await rowsWith(pool, col, `res.cloudinary.com/${cloud}/`);
      let refs = 0;
      for (const row of rows) {
        for (const url of textOf(col.kind, row.value).match(re()) ?? []) {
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

/** The backup's records, by Cloudinary id, when a backup folder is there. */
function loadBackup() {
  const backupDir = path.resolve(option(args, "backup", "media-backup"));
  const inventoryFile = path.join(backupDir, "inventory.json");
  if (!existsSync(inventoryFile)) return null;
  const inv = JSON.parse(readFileSync(inventoryFile, "utf8"));
  const resources = new Map(inv.resources.filter((r) => r.type === "upload").map((r) => [resourceId(r.resource_type, r.public_id), r]));
  const saved = new Map(readJsonl(path.join(backupDir, "files.jsonl")).map((d) => [d.id.replace(/@upload$/, ""), d]));
  return { dir: backupDir, resources, saved };
}

async function copy() {
  const c = cloudinary();
  const bucket = r2();
  if (!existsSync(files.plan)) throw new Error(`No plan: run "scan" first (${files.plan})`);
  const plan = JSON.parse(readFileSync(files.plan, "utf8"));
  if (plan.cloud !== c.cloud) throw new Error(`The plan is for cloud "${plan.cloud}", not "${c.cloud}"`);
  const backup = loadBackup();
  if (!backup && !flag(args, "no-backup")) throw new Error(`No backup found (${path.resolve(option(args, "backup", "media-backup"))}): run scripts/media/backup-cloudinary.mjs first, or pass --no-backup.`);

  const done = new Map(readJsonl(files.copied).map((r) => [r.url, r]));
  const doneKeys = new Map([...done.values()].map((r) => [r.key, r]));
  const queue = plan.urls.filter((u) => !done.has(u.url));
  console.log(`${plan.urls.length} in the plan, ${done.size} already copied, ${queue.length} to go.${backup ? ` Checking originals against ${backup.dir}.` : ""}`);

  let copied = 0;
  let failed = 0;
  let bytes = 0;
  const started = Date.now();
  const record = (r) => {
    appendFileSync(files.copied, JSON.stringify(r) + "\n");
    doneKeys.set(r.key, r);
    copied++;
  };

  async function one(entry) {
    // The same file under another URL (with/without a version) is already there.
    const twin = doneKeys.get(entry.key);
    if (twin) return record({ ...twin, url: entry.url, at: new Date().toISOString() });

    const res = await retry(async () => {
      const r = await fetch(c.download(entry.url), { headers: entry.transformed ? { Accept: "image/webp,image/*;q=0.8,*/*;q=0.5" } : {}, signal: AbortSignal.timeout(60_000) });
      if (r.status === 404 || r.status === 410) throw Object.assign(new Error(`Cloudinary answers ${r.status}`), { permanent: true });
      if (!r.ok) throw new Error(`Cloudinary answers ${r.status}`);
      return r;
    });
    const body = Buffer.from(await res.arrayBuffer());
    const hash = sha256(body);
    const type = res.headers.get("content-type")?.split(";")[0].trim() || "application/octet-stream";

    // A URL that serves the original must be the backed-up original, byte for byte.
    const id = resourceId(entry.type, entry.publicId);
    const resource = backup?.resources.get(id);
    let original = false;
    if (servesOriginal(entry, resource)) {
      if (resource.bytes != null && body.length !== Number(resource.bytes)) throw Object.assign(new Error(`${body.length} bytes, Cloudinary's record says ${resource.bytes}`), { permanent: true });
      const saved = backup.saved.get(id);
      if (!saved) throw Object.assign(new Error("not in the backup yet: run backup-cloudinary.mjs download first"), { permanent: true });
      if (saved.sha256 !== hash) throw Object.assign(new Error("differs from the backed-up original"), { permanent: true });
      original = true;
    }

    const headers = { "content-type": type, "cache-control": CACHE_FOREVER, "x-amz-meta-sha256": hash };
    if (entry.type === "raw") headers["content-disposition"] = attachmentDisposition(entry.key.split("/").pop());

    // Never overwrite: a key that's there already is fine only with the same bytes.
    const existing = await headObject(bucket, entry.key);
    if (existing) {
      if (existing.sha256 !== hash || existing.bytes !== body.length) throw Object.assign(new Error(`R2 already holds other content at ${entry.key}: left alone`), { permanent: true });
    } else {
      await retry(async () => {
        const put = await fetch(bucket.sign("PUT", entry.key, { ...headers, "if-none-match": "*", "content-length": String(body.length) }), {
          method: "PUT",
          headers: { ...headers, "if-none-match": "*" },
          body,
          signal: AbortSignal.timeout(120_000),
        });
        if (put.status === 412) return; // landed meanwhile (an earlier try): checked below
        if (!put.ok) throw new Error(`R2 PUT ${put.status}: ${(await put.text()).slice(0, 200)}`);
      });
    }

    // Read it back from the bucket: the bytes there must be these bytes.
    const stored = await retry(() => readObject(bucket, entry.key));
    if (sha256(stored) !== hash) throw Object.assign(new Error(`R2 holds different bytes at ${entry.key}`), { permanent: true });
    const meta = await headObject(bucket, entry.key);
    if (meta?.sha256 !== hash) throw Object.assign(new Error(`R2 object ${entry.key} has another SHA-256 in its metadata`), { permanent: true });

    record({ url: entry.url, key: entry.key, bytes: body.length, sha256: hash, type, original, at: new Date().toISOString() });
    bytes += body.length;
  }

  const progress = setInterval(() => {
    const secs = (Date.now() - started) / 1000;
    console.log(`… ${copied + failed}/${queue.length} (${(bytes / 1e6).toFixed(1)} MB, ${failed} failed, ${(copied / secs).toFixed(1)}/s)`);
  }, 10_000);
  await eachLimit(
    queue,
    Math.max(1, Math.min(16, Number(option(args, "concurrency", "6")) || 6)),
    one,
    (entry, error) => {
      failed++;
      appendFileSync(files.failed, JSON.stringify({ url: entry.url, key: entry.key, error: String(error.message ?? error), at: new Date().toISOString() }) + "\n");
    },
  );
  clearInterval(progress);
  console.log(`Copied ${copied}, failed ${failed} (${(bytes / 1e6).toFixed(1)} MB this run).`);
  if (failed) {
    console.log(`Failures: ${files.failed} — run "copy" again to retry. A URL that failed keeps pointing at Cloudinary.`);
    process.exitCode = 1;
  }
}

/** Copied URL → its R2 URL, only for copies checked by SHA-256. */
function copiedMap(bucket) {
  const map = new Map();
  const keys = new Map();
  for (const r of readJsonl(files.copied)) {
    if (!r.sha256) continue;
    map.set(r.url, bucket.url(r.key));
    keys.set(r.url, r);
  }
  if (!map.size) throw new Error(`Nothing copied yet: run "copy" first (${files.copied})`);
  return { map, keys };
}

async function rewrite() {
  const { cloud } = cloudinary();
  const bucket = r2();
  const apply = flag(args, "apply");
  if (apply && !flag(args, "confirm-db-backup")) throw new Error("rewrite --apply changes the DB: take a full DB backup first (pg_dump + a Neon branch), then add --confirm-db-backup.");
  const { map, keys } = copiedMap(bucket);
  const re = cloudinaryUrlRe(cloud);
  const pool = db();
  const summary = [];
  try {
    // 1. Work out every change first.
    const changes = [];
    for (const col of columns()) {
      for (const row of await rowsWith(pool, col, `res.cloudinary.com/${cloud}/`)) {
        const after = swap(col.kind, row.value, map, re);
        if (!same(after, row.value)) changes.push({ col, row, after });
      }
    }

    // 2. Every copy those changes point at must be in the bucket, intact.
    const needed = new Map();
    for (const { col, row } of changes)
      for (const url of textOf(col.kind, row.value).match(re) ?? []) if (keys.has(url)) needed.set(keys.get(url).key, keys.get(url));
    if (apply) {
      const missing = [];
      await eachLimit([...needed.values()], 8, async (r) => {
        const head = await headObject(bucket, r.key);
        if (!head || head.bytes !== r.bytes || head.sha256 !== r.sha256) missing.push(r.key);
      }, (r) => missing.push(r.key));
      if (missing.length) throw new Error(`${missing.length} copy(ies) aren't in the bucket as recorded (e.g. ${missing[0]}): nothing written. Run "verify".`);
      console.log(`✓ All ${needed.size} R2 copies the DB will point at are in the bucket with their SHA-256.`);
    }

    // 3. Write, one cell at a time, old value saved first.
    const backup = path.join(dir, `backup-${new Date().toISOString().replace(/[:.]/g, "-")}.jsonl`);
    const counts = new Map();
    for (const { col, row, after } of changes) {
      const k = `${col.table}.${col.column}`;
      const cnt = counts.get(k) ?? { changed: 0, raced: 0 };
      counts.set(k, cnt);
      if (!apply) {
        cnt.changed++;
        continue;
      }
      appendFileSync(backup, JSON.stringify({ table: col.table, column: col.column, kind: col.kind, id: row.id, before: row.value, after }) + "\n");
      if (await writeCell(pool, col, row.id, row.value, after)) cnt.changed++;
      else cnt.raced++;
    }
    for (const [column, c] of counts) summary.push({ column, [apply ? "updated" : "would update"]: c.changed, ...(c.raced ? { "changed meanwhile (skipped)": c.raced } : {}) });
    console.table(summary);
    if (!apply) console.log(`Dry run with ${map.size} copied URL(s), ${needed.size} file(s) in use. Run again with --apply --confirm-db-backup to write.`);
    else console.log(`Done. Old values: ${backup}\nUndo with: node scripts/media/migrate-cloudinary.mjs restore --backup-file ${path.relative(process.cwd(), backup)} --apply`);
  } finally {
    await pool.end();
  }
}

async function restore() {
  const file = option(args, "backup-file") ?? option(args, "backup");
  if (!file || !existsSync(file)) throw new Error("Pass --backup-file <file> (written by rewrite --apply)");
  const apply = flag(args, "apply");
  const lines = readJsonl(file).reverse();
  for (const line of lines) if (!listed(line.table, line.column)) throw new Error(`Unknown column ${line.table}.${line.column}`);
  const pool = db();
  let restored = 0;
  let skipped = 0;
  try {
    for (const line of lines) {
      const col = { table: line.table, column: line.column, kind: line.kind };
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
  if (apply && skipped) process.exitCode = 1;
}

async function verify() {
  const { cloud } = cloudinary();
  const bucket = r2();
  const deep = flag(args, "deep");
  const problems = [];
  const records = new Map(readJsonl(files.copied).filter((r) => r.sha256).map((r) => [r.key, r]));

  // 1. Every copy is in the bucket as recorded.
  let checked = 0;
  await eachLimit([...records.values()], 8, async (r) => {
    const head = await headObject(bucket, r.key);
    if (!head) return problems.push(`copy missing from the bucket: ${r.key}`);
    if (head.bytes !== r.bytes || head.sha256 !== r.sha256) return problems.push(`copy differs from its record: ${r.key}`);
    if (deep && sha256(await readObject(bucket, r.key)) !== r.sha256) return problems.push(`copy's bytes differ: ${r.key}`);
    checked++;
  }, (r, e) => problems.push(`can't check ${r.key}: ${e.message}`));
  console.log(`${checked}/${records.size} copies in the bucket match their SHA-256${deep ? " (bytes re-read)" : ""}.`);

  // 2. Every R2 URL in the DB answers on the public domain; what's left on Cloudinary.
  const pool = db();
  const ours = new Map();
  const left = [];
  let unlisted = [];
  try {
    const r2Re = new RegExp(`${bucket.publicUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/casho/[^\\s"'<>\\\\()?#]+`, "g");
    for (const col of columns()) {
      for (const row of await rowsWith(pool, col, `${bucket.publicUrl}/casho/`)) {
        for (const url of textOf(col.kind, row.value).match(r2Re) ?? []) ours.set(url, ours.get(url) ?? `${col.table}.${col.column} ${row.id}`);
      }
      for (const row of await rowsWith(pool, col, `res.cloudinary.com/${cloud}/`)) {
        for (const url of textOf(col.kind, row.value).match(cloudinaryUrlRe(cloud)) ?? []) if (target(url)) left.push({ where: `${col.table}.${col.column}`, id: row.id, url });
      }
    }
    unlisted = (await auditColumns(pool)).filter((f) => !f.listed && f["our cloud"]);
  } finally {
    await pool.end();
  }

  let answering = 0;
  await eachLimit([...ours.entries()], 8, async ([url, where]) => {
    const res = await retry(async () => {
      const r = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(30_000) });
      if (r.status >= 500) throw new Error(`HTTP ${r.status}`);
      return r;
    });
    if (!res.ok) return problems.push(`${res.status} ${url} (${where})`);
    answering++;
  }, ([url, where], e) => problems.push(`${e.message} ${url} (${where})`));
  console.log(`${answering}/${ours.size} R2 URLs in the DB answer on ${bucket.publicUrl}.`);

  if (left.length) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "left-on-cloudinary.jsonl"), left.map((l) => JSON.stringify(l)).join("\n") + "\n");
    console.log(`${left.length} reference(s) still on Cloudinary (sample-catalog photos aside) → ${path.join(dir, "left-on-cloudinary.jsonl")}`);
  } else console.log("✓ No Cloudinary URLs of ours left in the listed columns (sample-catalog photos aside).");
  for (const u of unlisted) problems.push(`column not in lib/media/sources.ts holds ${u["our cloud"]} row(s) with our Cloudinary URLs: ${u.column}`);

  if (problems.length) {
    for (const p of problems.slice(0, 100)) console.error(`✗ ${p}`);
    if (problems.length > 100) console.error(`… and ${problems.length - 100} more`);
    process.exitCode = 1;
  } else console.log("✓ Verified.");
}

const commands = { audit, scan, copy, rewrite, restore, verify };
if (!commands[command]) {
  console.error("Usage: node scripts/media/migrate-cloudinary.mjs <audit|scan|copy|rewrite|restore|verify> [--dir media-migration] [--apply]");
  process.exit(1);
}
await commands[command]().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
