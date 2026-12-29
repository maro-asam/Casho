/**
 * Tests only: an in-memory Postgres (PGlite) built from prisma/schema.prisma,
 * with a Prisma client on it. Never touches DATABASE_URL.
 */
import { spawnSync } from "node:child_process";
import type { PrismaClient } from "@prisma/client";

// PGlite comes with prisma (@prisma/dev), not as a direct dependency: load it untyped so the
// app's type check never depends on its version, and skip the suite where it isn't installed.
const load = (specifier: string) => import(/* @vite-ignore */ specifier);

export const hasPglite: boolean = await load("@electric-sql/pglite-socket").then(
  () => true,
  () => false,
);

export async function startPglite(): Promise<{ prisma: PrismaClient; stop: () => Promise<void> }> {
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
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  return {
    prisma,
    stop: async () => {
      await prisma.$disconnect();
      await pool.end();
      await server.stop();
      await db.close();
    },
  };
}
