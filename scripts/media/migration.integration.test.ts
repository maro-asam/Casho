/**
 * The whole Cloudinary → R2 move, run as the real scripts (child processes)
 * against an in-memory Postgres built from prisma/schema.prisma (PGlite) and a
 * local fake of Cloudinary (Admin API + delivery) and of the R2 bucket (S3 API
 * + public domain). Nothing here reads .env or touches a real service: the
 * scripts run in an empty temp folder with every variable set.
 *
 * backup → audit → scan → copy → rewrite → verify → restore, and the ways it
 * must refuse: a key already holding other bytes is never overwritten, a
 * tampered backup is caught, rewrite --apply needs --confirm-db-backup, a
 * missing copy fails verify, and restore leaves a merchant's later edit alone.
 */
import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 180_000 });

const ROOT = path.resolve(import.meta.dirname, "../..");
// Node strips TypeScript itself where it can; elsewhere (some distro builds) jiti runs the scripts.
const JITI = path.join(ROOT, "node_modules/jiti/lib/jiti-cli.mjs");
const RUNNER = (process as { features?: { typescript?: unknown } }).features?.typescript ? [] : [JITI];
const load = (specifier: string) => import(/* @vite-ignore */ specifier);
const ready = (RUNNER.length === 0 || existsSync(JITI)) && (await load("@electric-sql/pglite-socket").then(() => true, () => false));

const CLOUD = "democloud";
const CLD = `https://res.cloudinary.com/${CLOUD}`;
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const md5 = (b: Buffer) => createHash("md5").update(b).digest("hex");

// ─── Fake Cloudinary + R2 ────────────────────────────────────────────────────

/** Originals on "Cloudinary", by public path (with extension). */
const originals = new Map<string, { bytes: Buffer; type: string; rt: "image" | "raw" }>([
  ["casho/uploads/products/shoe.jpg", { bytes: Buffer.from("JPEG shoe original"), type: "image/jpeg", rt: "image" }],
  ["casho/uploads/products/bag.png", { bytes: Buffer.from("PNG bag original"), type: "image/png", rt: "image" }],
  ["casho/uploads/logos/logo.png", { bytes: Buffer.from("PNG logo"), type: "image/png", rt: "image" }],
  ["casho/uploads/digital/guide.pdf", { bytes: Buffer.from("%PDF guide"), type: "application/pdf", rt: "raw" }],
  ["casho/uploads/products/taken.jpg", { bytes: Buffer.from("JPEG taken"), type: "image/jpeg", rt: "image" }],
  ["casho/uploads/demo-kit/fashion/x.jpg", { bytes: Buffer.from("JPEG demo"), type: "image/jpeg", rt: "image" }],
]);
const transformed = (p: string) => Buffer.from(`WEBP of ${p}`);
const bucket = new Map<string, { body: Buffer; headers: Record<string, string> }>();

function inventory(rt: string, type: string) {
  if (type !== "upload") return [];
  return [...originals.entries()]
    .filter(([, f]) => f.rt === rt)
    .map(([p, f]) => {
      const dot = p.lastIndexOf(".");
      return {
        resource_type: rt,
        type,
        public_id: rt === "raw" ? p : p.slice(0, dot),
        format: rt === "raw" ? undefined : p.slice(dot + 1),
        version: 1,
        bytes: f.bytes.length,
        etag: md5(f.bytes),
        secure_url: `${CLD}/${rt}/upload/v1/${p}`,
      };
    });
}

let server: Server;
let base = "";
function startFakes() {
  server = createServer(async (req, res) => {
    const url = new URL(req.url!, "http://x");
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = Buffer.concat(chunks);
    const parts = url.pathname.split("/").filter(Boolean);

    if (parts[0] === "api") {
      // /api/v1_1/<cloud>/resources/<rt>/<type>
      const [, , , , rt, type] = parts;
      return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ resources: inventory(rt, type) }));
    }
    if (parts[0] === "cld") {
      // /cld/<cloud>/<rt>/upload/[transformation/][v1/]casho/…
      const rest = parts.slice(4);
      const start = rest.indexOf("casho");
      const publicPath = decodeURIComponent(rest.slice(start).join("/"));
      const file = originals.get(publicPath);
      if (!file) return res.writeHead(404).end();
      const isTransformed = rest.slice(0, start).some((s) => !/^v\d+$/.test(s));
      const out = isTransformed ? transformed(publicPath) : file.bytes;
      return res.writeHead(200, { "content-type": isTransformed ? "image/webp" : file.type, "content-length": out.length }).end(out);
    }
    if (parts[0] === "s3" || parts[0] === "pub") {
      const key = decodeURIComponent((parts[0] === "s3" ? parts.slice(2) : parts.slice(1)).join("/"));
      const obj = bucket.get(key);
      if (req.method === "PUT" && parts[0] === "s3") {
        if (req.headers["if-none-match"] === "*" && obj) return res.writeHead(412).end("<Error><Code>PreconditionFailed</Code></Error>");
        const headers: Record<string, string> = {};
        for (const [k, v] of Object.entries(req.headers)) if (/^(content-type|cache-control|content-disposition|x-amz-meta-.+)$/.test(k)) headers[k] = String(v);
        bucket.set(key, { body, headers });
        return res.writeHead(200).end();
      }
      if (req.method === "DELETE") {
        bucket.delete(key);
        return res.writeHead(204).end();
      }
      if (!obj) return res.writeHead(404).end();
      res.writeHead(200, { ...obj.headers, "content-length": obj.body.length });
      return res.end(req.method === "HEAD" ? undefined : obj.body);
    }
    res.writeHead(404).end();
  });
  return new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", () => {
      base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
      resolve();
    }),
  );
}

// ─── DB + scripts ────────────────────────────────────────────────────────────

let dbUrl = "";
let work = "";
let stopDb: (() => Promise<void>) | null = null;
type Pool = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>; end: () => Promise<void> };
let pool: Pool;

function run(script: "migrate-cloudinary" | "backup-cloudinary", ...args: string[]) {
  return new Promise<{ code: number; out: string }>((resolve) => {
    const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [...RUNNER, path.join(ROOT, `scripts/media/${script}.mjs`), ...args], {
      cwd: work,
      env: {
        NODE_ENV: "test",
        PATH: process.env.PATH,
        DATABASE_URL: dbUrl,
        NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: CLOUD,
        CLOUDINARY_API_KEY: "k",
        CLOUDINARY_API_SECRET: "s",
        CLOUDINARY_API_BASE: `${base}/api`,
        CLOUDINARY_DELIVERY_BASE: `${base}/cld`,
        R2_ACCOUNT_ID: "acc",
        R2_ACCESS_KEY_ID: "id",
        R2_SECRET_ACCESS_KEY: "secret",
        R2_BUCKET: "casho-media",
        R2_PUBLIC_URL: `${base}/pub`,
        R2_S3_ENDPOINT: `${base}/s3`,
      },
    });
    let out = "";
    child.stdout.on("data", (d: Buffer) => (out += d));
    child.stderr.on("data", (d: Buffer) => (out += d));
    child.on("close", (code: number | null) => resolve({ code: code ?? 1, out }));
  });
}

async function snapshot() {
  const [products, settings] = await Promise.all([
    pool.query(`SELECT "id","image","images","digitalUrl" FROM "Product" ORDER BY "id"`),
    pool.query(`SELECT "id","logo","themeConfig" FROM "StoreSettings" ORDER BY "id"`),
  ]);
  return { products: products.rows, settings: settings.rows };
}

beforeAll(async () => {
  if (!ready) return;
  await startFakes();
  work = mkdtempSync(path.join(tmpdir(), "casho-migrate-"));

  const ddl = spawnSync("npx", ["prisma", "migrate", "diff", "--from-empty", "--to-schema", "prisma/schema.prisma", "--script"], { cwd: ROOT, encoding: "utf8" });
  if (ddl.status !== 0) throw new Error(ddl.stderr);
  const { PGlite } = await load("@electric-sql/pglite");
  const { PGLiteSocketServer } = await load("@electric-sql/pglite-socket");
  const pg = await import("pg");
  const db = await PGlite.create();
  await db.exec(ddl.stdout.split("\n").filter((l: string) => !l.startsWith("Loaded Prisma config")).join("\n"));
  const sock = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1", maxConnections: 8 });
  await sock.start();
  dbUrl = `postgresql://postgres:postgres@${sock.getServerConn()}/postgres`;
  pool = new pg.default.Pool({ connectionString: dbUrl, max: 1 }) as unknown as Pool;
  stopDb = async () => {
    await pool.end();
    await sock.stop();
    await db.close();
  };

  // Seeded through Prisma (its defaults fill the required columns).
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("@prisma/client");
  const seedPool = new pg.default.Pool({ connectionString: dbUrl, max: 1 });
  const prisma = new PrismaClient({ adapter: new PrismaPg(seedPool) });
  const user = await prisma.user.create({ data: { email: "o@x.com" } });
  const store = await prisma.store.create({ data: { name: "S", slug: "s1", userId: user.id } });
  const category = await prisma.category.create({ data: { storeId: store.id, name: "All", slug: "all" } });
  const product = (id: string, image: string, images: string[], digitalUrl: string | null = null) =>
    prisma.product.create({ data: { id, storeId: store.id, categoryId: category.id, name: id, slug: id, price: 100, image, images, digitalUrl } });
  await product("p1", `${CLD}/image/upload/v1/casho/uploads/products/shoe.jpg`, [
    `${CLD}/image/upload/v1/casho/uploads/products/shoe.jpg`,
    `${CLD}/image/upload/f_auto,q_auto/v1/casho/uploads/products/bag.png`,
  ]);
  await product("p2", `${CLD}/image/upload/v1/casho/uploads/demo-kit/fashion/x.jpg`, [], `${CLD}/raw/upload/v1/casho/uploads/digital/guide.pdf`);
  await product("p3", `${CLD}/image/upload/v1/casho/uploads/products/gone.jpg`, []); // Cloudinary no longer has it
  await product("p4", `${CLD}/image/upload/v1/casho/uploads/products/taken.jpg`, []);
  await prisma.storeSettings.create({
    data: {
      id: "ss1",
      storeId: store.id,
      logo: `${CLD}/image/upload/v1/casho/uploads/logos/logo.png`,
      themeConfig: { hero: { image: `${CLD}/image/upload/v1/casho/uploads/products/shoe.jpg`, title: "Hi" } },
    },
  });
  await prisma.$disconnect();
  await seedPool.end();
  // R2 already holds other bytes where taken.jpg would go: must never be overwritten.
  bucket.set("casho/uploads/products/taken.jpg", { body: Buffer.from("someone else's file"), headers: { "content-type": "image/jpeg" } });
});

afterAll(async () => {
  await stopDb?.();
  server?.close();
  if (work) rmSync(work, { recursive: true, force: true });
});

// ─── The move ────────────────────────────────────────────────────────────────

describe.skipIf(!ready)("Cloudinary → R2 move, end to end", () => {
  let before: Awaited<ReturnType<typeof snapshot>>;
  let backupFile = "";

  it("backs up every original, checked against Cloudinary's size and MD5, and catches a tampered copy", async () => {
    expect((await run("backup-cloudinary", "inventory")).code).toBe(0);
    const dl = await run("backup-cloudinary", "download");
    expect(dl.code, dl.out).toBe(0);
    expect((await run("backup-cloudinary", "check")).out).toContain("6/6 file(s) on disk match");

    const file = path.join(work, "media-backup/files/upload/image/casho/uploads/products/shoe.jpg");
    expect(readFileSync(file).equals(originals.get("casho/uploads/products/shoe.jpg")!.bytes)).toBe(true);
    writeFileSync(file, "tampered");
    const bad = await run("backup-cloudinary", "check");
    expect(bad.code).toBe(1);
    expect(bad.out).toContain("changed on disk");
    writeFileSync(file, originals.get("casho/uploads/products/shoe.jpg")!.bytes);
    expect((await run("backup-cloudinary", "check")).code).toBe(0);
  });

  it("audit finds a column outside lib/media/sources.ts that holds our URLs", async () => {
    await pool.query(`CREATE TABLE "ZzExtra" ("id" text PRIMARY KEY, "note" text)`);
    await pool.query(`INSERT INTO "ZzExtra" VALUES ('z1', $1)`, [`see ${CLD}/image/upload/v1/casho/uploads/products/shoe.jpg`]);
    const found = await run("migrate-cloudinary", "audit");
    expect(found.code).toBe(1);
    expect(found.out).toContain("ZzExtra.note");
    await pool.query(`DROP TABLE "ZzExtra"`);
    expect((await run("migrate-cloudinary", "audit")).code).toBe(0);
  });

  it("copies with SHA-256 read back from the bucket, never overwriting a key that holds other bytes", async () => {
    before = await snapshot();
    expect((await run("migrate-cloudinary", "scan")).code).toBe(0);
    const copy = await run("migrate-cloudinary", "copy");
    expect(copy.code).toBe(1); // gone.jpg and taken.jpg fail; the rest copy
    expect(copy.out).toContain("failed 2");

    const failed = readFileSync(path.join(work, "media-migration/failed.jsonl"), "utf8");
    expect(failed).toContain("gone.jpg");
    expect(failed).toContain("already holds other content");
    expect(bucket.get("casho/uploads/products/taken.jpg")!.body.toString()).toBe("someone else's file");

    const shoe = bucket.get("casho/uploads/products/shoe.jpg")!;
    expect(shoe.body.equals(originals.get("casho/uploads/products/shoe.jpg")!.bytes)).toBe(true);
    expect(shoe.headers["x-amz-meta-sha256"]).toBe(sha(shoe.body));
    expect(shoe.headers["cache-control"]).toContain("immutable");
    const guide = bucket.get("casho/uploads/digital/guide.pdf")!;
    expect(guide.headers["content-disposition"]).toMatch(/^attachment;/);
    const bagKey = [...bucket.keys()].find((k) => k.startsWith("casho/uploads/products/bag~"))!;
    expect(bucket.get(bagKey)!.body.toString()).toBe("WEBP of casho/uploads/products/bag.png");
    expect([...bucket.keys()].some((k) => k.includes("demo-kit"))).toBe(false);

    // Re-running copies nothing twice.
    const again = await run("migrate-cloudinary", "copy");
    expect(again.out).toContain("Copied 0");
  });

  it("rewrite changes nothing without --apply --confirm-db-backup", async () => {
    const dry = await run("migrate-cloudinary", "rewrite");
    expect(dry.code).toBe(0);
    expect(dry.out).toContain("Dry run");
    const refused = await run("migrate-cloudinary", "rewrite", "--apply");
    expect(refused.code).toBe(1);
    expect(refused.out).toContain("--confirm-db-backup");
    expect(await snapshot()).toEqual(before);
  });

  it("rewrite --apply refuses when a copy it would point at isn't in the bucket", async () => {
    const saved = bucket.get("casho/uploads/logos/logo.png")!;
    bucket.delete("casho/uploads/logos/logo.png");
    const res = await run("migrate-cloudinary", "rewrite", "--apply", "--confirm-db-backup");
    expect(res.code).toBe(1);
    expect(res.out).toContain("nothing written");
    expect(await snapshot()).toEqual(before);
    bucket.set("casho/uploads/logos/logo.png", saved);
  });

  it("rewrite --apply swaps every copied URL (text, arrays, JSON) and leaves the rest", async () => {
    const res = await run("migrate-cloudinary", "rewrite", "--apply", "--confirm-db-backup");
    expect(res.code, res.out).toBe(0);
    backupFile = res.out.match(/--backup-file (\S+)/)![1];

    const now = await snapshot();
    const p = Object.fromEntries(now.products.map((r) => [r.id, r]));
    expect(p.p1.image).toBe(`${base}/pub/casho/uploads/products/shoe.jpg`);
    expect((p.p1.images as string[])[1]).toMatch(new RegExp(`^${base}/pub/casho/uploads/products/bag~[0-9a-f]{8}\\.png$`));
    expect(p.p2.digitalUrl).toBe(`${base}/pub/casho/uploads/digital/guide.pdf`);
    expect(p.p2.image).toBe(before.products.find((r) => r.id === "p2")!.image); // sample photo stays
    expect(p.p3.image).toBe(before.products.find((r) => r.id === "p3")!.image); // never copied: stays
    expect(p.p4.image).toBe(before.products.find((r) => r.id === "p4")!.image); // conflict: stays
    expect(now.settings[0].logo).toBe(`${base}/pub/casho/uploads/logos/logo.png`);
    expect(now.settings[0].themeConfig).toEqual({ hero: { image: `${base}/pub/casho/uploads/products/shoe.jpg`, title: "Hi" } });
  });

  it("verify passes, then fails when a copy goes missing from the bucket", async () => {
    const ok = await run("migrate-cloudinary", "verify", "--deep");
    expect(ok.code, ok.out).toBe(0);
    expect(ok.out).toContain("Verified");
    expect(ok.out).toContain("reference(s) still on Cloudinary"); // gone.jpg + taken.jpg

    const saved = bucket.get("casho/uploads/products/shoe.jpg")!;
    bucket.delete("casho/uploads/products/shoe.jpg");
    const bad = await run("migrate-cloudinary", "verify");
    expect(bad.code).toBe(1);
    expect(bad.out).toContain("copy missing from the bucket: casho/uploads/products/shoe.jpg");
    expect(bad.out).toContain("404");
    bucket.set("casho/uploads/products/shoe.jpg", saved);
  });

  it("restore puts every old value back, except a cell the merchant changed since", async () => {
    await pool.query(`UPDATE "StoreSettings" SET "logo" = 'https://example.com/merchant-new-logo.png' WHERE "id" = 'ss1'`);
    const res = await run("migrate-cloudinary", "restore", "--backup-file", backupFile, "--apply");
    expect(res.code).toBe(1);
    expect(res.out).toContain("skipped 1");

    const now = await snapshot();
    expect(now.products).toEqual(before.products);
    expect(now.settings[0].themeConfig).toEqual(before.settings[0].themeConfig);
    expect(now.settings[0].logo).toBe("https://example.com/merchant-new-logo.png");
  });
});
