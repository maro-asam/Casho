// Drops a stale year from published blog titles ("… في مصر 2025 | دليل شامل"):
// an old year in the title costs clicks in search results. Slugs never change.
//
//   node --env-file=.env scripts/seo/refresh-blog-years.mjs            # shows the changes
//   node --env-file=.env scripts/seo/refresh-blog-years.mjs --apply    # saves them
//   (--year 2026 for another year; the default is 2025)
//
// It only touches title and seoTitle. Read an article before re-dating it: the
// text may still quote that year's prices.
import pg from "pg";

const apply = process.argv.includes("--apply");
const i = process.argv.indexOf("--year");
const year = i > 0 ? process.argv[i + 1] : "2025";
if (!/^20\d\d$/.test(year ?? "")) throw new Error("--year takes a year like 2025");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

const clean = (text) =>
  text &&
  text
    .replace(new RegExp(`\\s*${year}`, "g"), "")
    .replace(/\s+([|:،])/g, (_, c) => (c === "|" ? " |" : c))
    .replace(/\s{2,}/g, " ")
    .replace(/[\s|—:-]+$/, "")
    .trim();

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  const { rows } = await db.query(
    `SELECT id, slug, title, "seoTitle" FROM "BlogPost" WHERE status = 'PUBLISHED' AND (title LIKE $1 OR "seoTitle" LIKE $1) ORDER BY slug`,
    [`%${year}%`],
  );
  if (apply) await db.query("BEGIN");
  for (const row of rows) {
    const title = clean(row.title);
    const seoTitle = clean(row.seoTitle);
    console.log(`\n${row.slug}`);
    if (title !== row.title) console.log(`  title:    ${row.title}\n         →  ${title}`);
    if (seoTitle !== row.seoTitle) console.log(`  seoTitle: ${row.seoTitle}\n         →  ${seoTitle}`);
    if (apply) await db.query(`UPDATE "BlogPost" SET title = $2, "seoTitle" = $3 WHERE id = $1`, [row.id, title, seoTitle]);
  }
  if (apply) await db.query("COMMIT");
  console.log(`\n${rows.length} article(s) ${apply ? "updated" : "would change. Run again with --apply to save."}`);
} finally {
  await db.end();
}
