/**
 * Store-deletion media cleanup against a real Postgres (in-memory PGlite built
 * from prisma/schema.prisma — nothing here touches DATABASE_URL), with R2 and
 * Cloudinary stubbed: a deleted store's files go, from both, and a file any
 * other row still points at stays.
 */
import { spawnSync } from "node:child_process";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const load = (specifier: string) => import(/* @vite-ignore */ specifier);
const hasPglite = await load("@electric-sql/pglite-socket").then(
  () => true,
  () => false,
);

const state = vi.hoisted(() => ({ prisma: null as unknown as PrismaClient }));
vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return state.prisma;
  },
}));

const { collectStoreMedia, purgeUnusedMedia } = await import("./cleanup");

let stop: (() => Promise<void>) | null = null;

beforeAll(async () => {
  if (!hasPglite) return;
  const ddl = spawnSync("npx", ["prisma", "migrate", "diff", "--from-empty", "--to-schema", "prisma/schema.prisma", "--script"], { encoding: "utf8" });
  if (ddl.status !== 0) throw new Error(ddl.stderr);
  const sql = ddl.stdout
    .split("\n")
    .filter((l) => !l.startsWith("Loaded Prisma config"))
    .join("\n");

  const { PGlite } = await load("@electric-sql/pglite");
  const { PGLiteSocketServer } = await load("@electric-sql/pglite-socket");
  const pg = await import("pg");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("@prisma/client");

  const db = await PGlite.create();
  await db.exec(sql);
  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1" });
  await server.start();
  const pool = new pg.default.Pool({ connectionString: `postgresql://postgres:postgres@${server.getServerConn()}/postgres`, max: 1 });
  pool.on("error", () => {});
  state.prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  stop = async () => {
    await state.prisma.$disconnect();
    await pool.end();
    await server.stop();
    await db.close();
  };
});

afterAll(async () => {
  await stop?.();
});

const R2 = "https://media.example.com";
const CLD = "https://res.cloudinary.com/democloud/image/upload/v1";

beforeEach(() => {
  vi.stubEnv("R2_ACCOUNT_ID", "acc");
  vi.stubEnv("R2_ACCESS_KEY_ID", "key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
  vi.stubEnv("R2_BUCKET", "casho-media");
  vi.stubEnv("R2_PUBLIC_URL", R2);
  vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "democloud");
  vi.stubEnv("CLOUDINARY_API_KEY", "ck");
  vi.stubEnv("CLOUDINARY_API_SECRET", "cs");
  vi.stubEnv("MEDIA_PURGE", "on");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

let seq = 0;
async function newStore() {
  const p = state.prisma;
  seq++;
  const user = await p.user.create({ data: { email: `owner${seq}@shop.com` } });
  const store = await p.store.create({ data: { name: `S${seq}`, slug: `media-${seq}`, userId: user.id } });
  const category = await p.category.create({ data: { storeId: store.id, name: "All", slug: `media-all-${seq}` } });
  return { id: store.id, categoryId: category.id };
}

async function product(store: { id: string; categoryId: string }, image: string, images: string[] = [image]) {
  seq++;
  return state.prisma.product.create({
    data: { storeId: store.id, categoryId: store.categoryId, name: `P${seq}`, slug: `media-p-${seq}`, price: 100, image, images },
  });
}

describe.skipIf(!hasPglite)("store media cleanup", () => {
  it("deletes a deleted store's files from R2 and Cloudinary, keeping what others still use", async () => {
    const p = state.prisma;
    const a = await newStore();
    const b = await newStore();

    await product(a, `${R2}/casho/uploads/products/a-own.webp`, [`${R2}/casho/uploads/products/a-own.webp`, `${R2}/casho/uploads/products/shared.webp`]);
    await product(a, `${CLD}/casho/uploads/products/c-own.jpg`);
    await product(a, `${R2}/casho/uploads/demo-kit/fashion/x.jpg`); // a sample photo: never collected
    await p.category.create({ data: { storeId: a.id, name: "C", slug: `media-c-${seq}`, image: `${R2}/casho/uploads/categories/cat.png` } });
    await p.storeSettings.create({
      data: { storeId: a.id, themeConfig: { sectionContent: { blocks: { b1: { kind: "image", image: `${R2}/casho/uploads/sections/art.png` } } } } },
    });
    await p.blogPost.create({ data: { title: "T", slug: `media-blog-${seq}`, content: `<img src="${R2}/casho/uploads/categories/cat.png">` } });
    await product(b, `${R2}/casho/uploads/products/shared.webp`);

    const media = await collectStoreMedia([a.id]);
    expect(media.r2.sort()).toEqual([
      "casho/uploads/categories/cat.png",
      "casho/uploads/products/a-own.webp",
      "casho/uploads/products/shared.webp",
      "casho/uploads/sections/art.png",
    ]);
    expect(media.cloudinary).toEqual([{ resourceType: "image", publicId: "casho/uploads/products/c-own" }]);

    // The store's rows go (the real delete is deleteStoreTree); the blog post and store B stay.
    await p.storeSettings.deleteMany({ where: { storeId: a.id } });
    await p.product.deleteMany({ where: { storeId: a.id } });
    await p.category.deleteMany({ where: { storeId: a.id } });

    const calls: { method: string; url: string }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ method: init?.method ?? "GET", url });
        if (url.startsWith("https://api.cloudinary.com/")) return Response.json({ deleted: { "casho/uploads/products/c-own": "deleted" } });
        return new Response(null, { status: 204 });
      }),
    );

    const result = await purgeUnusedMedia(media);

    expect(result).toEqual({ cloudinary: { found: 1, kept: 0, deleted: 1, failed: 0 }, r2: { found: 4, kept: 2, deleted: 2, failed: 0 } });
    const r2Deletes = calls.filter((c) => c.url.startsWith("https://acc.r2.cloudflarestorage.com/")).map((c) => new URL(c.url).pathname).sort();
    expect(r2Deletes).toEqual(["/casho-media/casho/uploads/products/a-own.webp", "/casho-media/casho/uploads/sections/art.png"]);
    expect(calls.every((c) => c.method === "DELETE")).toBe(true);
    expect(calls.find((c) => c.url.startsWith("https://api.cloudinary.com/"))?.url).toContain("public_ids%5B%5D=casho%2Fuploads%2Fproducts%2Fc-own");
  });

  it("deletes nothing anywhere unless MEDIA_PURGE=on", async () => {
    const fetchSpy = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchSpy);
    const media = { cloudinary: [{ resourceType: "image" as const, publicId: "casho/uploads/products/x" }], r2: ["casho/uploads/products/y.webp"] };

    for (const value of ["", "off", "1", "true"]) {
      vi.stubEnv("MEDIA_PURGE", value);
      expect(await purgeUnusedMedia(media)).toEqual({ cloudinary: "paused", r2: "paused" });
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("deletes nothing on R2 when R2 isn't configured", async () => {
    vi.stubEnv("R2_PUBLIC_URL", "");
    const a = await newStore();
    await product(a, `${R2}/casho/uploads/products/kept.webp`);
    expect((await collectStoreMedia([a.id])).r2).toEqual([]);
  });
});
