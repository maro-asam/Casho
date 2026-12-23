// Removes a deleted store's files: from Cloudinary (older uploads) and from
// the R2 bucket (uploads since the move).
//
// Uploads sit in folders by kind (casho/uploads/products, /logos…), not by
// store, so the only link from a file to its store is the URL saved in the
// DB. The admin delete actions therefore:
//   1. list the store's files from its rows before deleting (collectStoreMedia),
//   2. after the delete commits and the response is sent (queueMediaPurge),
//      re-check every source for a URL still pointing at each file — another
//      store, a blog post, a showcase card — and keep those,
//   3. delete the rest (Cloudinary's Admin API with the CDN cache
//      invalidated; R2's S3 API one object at a time).
// Deletes are permanent on both, so anything uncertain keeps the file: a
// failed re-check deletes nothing, and only casho/… files are ever touched.
// Best effort throughout — store deletion never waits on or fails for it.

import { Prisma } from "@prisma/client";
import { after } from "next/server";

import { prisma } from "@/lib/prisma";
import {
  assetKey,
  deletionBatches,
  extractCloudinaryAssets,
  likeContains,
  referencePattern,
  type CloudinaryAsset,
} from "@/lib/cloudinary/assets";
import { extractR2Keys } from "./keys";
import { deleteR2Object, r2Config } from "./r2";
import { MEDIA_SOURCES, type MediaSource } from "./sources";

/** A store's files, by where they're kept. Plain data: it crosses `after()`. */
export type StoreMedia = { cloudinary: CloudinaryAsset[]; r2: string[] };

const NO_MEDIA: StoreMedia = { cloudinary: [], r2: [] };

const OWNERS: Record<NonNullable<MediaSource["owner"]>, (storeIds: string[]) => Prisma.Sql> = {
  store: (storeIds) => Prisma.sql`"storeId" = ANY(${storeIds}::text[])`,
  sharksStory: (storeIds) =>
    Prisma.sql`"applicationId" IN (SELECT "id" FROM "SharksApplication" WHERE "storeId" = ANY(${storeIds}::text[]))`,
};

/** Patterns per re-check query. */
const PATTERN_CHUNK = 500;
/** R2 deletes in flight at once. */
const R2_DELETE_CONCURRENCY = 8;

type Provider<A> = {
  name: keyof StoreMedia;
  /** A LIKE pattern every row mentioning this provider's files matches. */
  marker: string;
  extract: (text: string) => A[];
  key: (asset: A) => string;
  /** A LIKE pattern for rows that may mention `asset` (re-parsed after). */
  pattern: (asset: A) => string;
  remove: (assets: A[]) => Promise<{ deleted: number; failed: number }>;
};

function cloudinaryProvider(): Provider<CloudinaryAsset> | null {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;

  /** One Admin API "delete resources" call (≤ 100 ids of one type). Returns how many were deleted. */
  async function destroy(batch: ReturnType<typeof deletionBatches>[number]) {
    const params = new URLSearchParams({ invalidate: "true" });
    for (const id of batch.publicIds) params.append("public_ids[]", id);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/resources/${batch.resourceType}/upload?${params}`, {
      method: "DELETE",
      headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}` },
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await response.json().catch(() => null)) as { deleted?: Record<string, string>; error?: { message?: string } } | null;
    if (!response.ok) throw new Error(data?.error?.message ?? `HTTP ${response.status}`);
    return Object.values(data?.deleted ?? {}).filter((status) => status === "deleted").length;
  }

  return {
    name: "cloudinary",
    marker: likeContains(`res.cloudinary.com/${cloudName}/`),
    extract: (text) => extractCloudinaryAssets(text, cloudName),
    key: assetKey,
    pattern: referencePattern,
    async remove(assets) {
      const result = { deleted: 0, failed: 0 };
      for (const batch of deletionBatches(assets)) {
        try {
          result.deleted += await destroy(batch);
        } catch (error) {
          result.failed += batch.publicIds.length;
          console.error(`[media] deleting ${batch.publicIds.length} Cloudinary ${batch.resourceType} file(s) failed`, error);
        }
      }
      return result;
    },
  };
}

function r2Provider(): Provider<string> | null {
  const config = r2Config();
  if (!config) return null;
  return {
    name: "r2",
    marker: likeContains(`${config.publicUrl}/casho/`),
    extract: (text) => extractR2Keys(text, config.publicUrl),
    key: (key) => key,
    pattern: (key) => likeContains(key.match(/^[A-Za-z0-9/_.-]+/)?.[0] ?? "casho/"),
    async remove(keys) {
      const result = { deleted: 0, failed: 0 };
      const queue = [...keys];
      const worker = async () => {
        for (let key = queue.shift(); key !== undefined; key = queue.shift()) {
          try {
            await deleteR2Object(config, key);
            result.deleted++;
          } catch (error) {
            result.failed++;
            console.error(`[media] deleting R2 object ${key} failed`, error);
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(R2_DELETE_CONCURRENCY, keys.length) }, worker));
      return result;
    },
  };
}

/** All of a row's URL-bearing columns as one space-separated string (arrays joined, JSON as text). */
function rowText(source: MediaSource) {
  const columns = [
    ...(source.text ?? []).map((c) => `"${c}"`),
    ...(source.arrays ?? []).map((c) => `array_to_string("${c}", ' ')`),
    ...(source.json ?? []).map((c) => `"${c}"::text`),
  ];
  return Prisma.raw(`concat_ws(' ', ${columns.join(", ")})`);
}

/** The files `provider` finds in `source`'s rows that match `filter`. */
async function scan<A>(provider: Provider<A>, source: MediaSource, filter: Prisma.Sql) {
  const text = rowText(source);
  const rows = await prisma.$queryRaw<{ text: string | null }[]>(
    Prisma.sql`SELECT ${text} AS "text" FROM ${Prisma.raw(`"${source.table}"`)} WHERE ${text} LIKE ${provider.marker} AND ${filter}`,
  );
  return rows.flatMap((row) => provider.extract(row.text ?? ""));
}

async function collect<A>(provider: Provider<A>, storeIds: string[]) {
  const owned = MEDIA_SOURCES.flatMap((s) => (s.owner ? [scan(provider, s, OWNERS[s.owner](storeIds))] : []));
  const found = new Map<string, A>();
  for (const asset of (await Promise.all(owned)).flat()) found.set(provider.key(asset), asset);
  return [...found.values()];
}

/** The files these stores' rows point at. Call before deleting them. Never throws. */
export async function collectStoreMedia(storeIds: string[]): Promise<StoreMedia> {
  if (!storeIds.length) return NO_MEDIA;
  const cloudinary = cloudinaryProvider();
  const r2 = r2Provider();
  if (!cloudinary) console.warn("[media] Cloudinary API keys missing — deleted stores keep their Cloudinary files");

  const [cloudinaryAssets, r2Keys] = await Promise.all([
    cloudinary
      ? collect(cloudinary, storeIds).catch((error) => {
          console.error("[media] listing a store's Cloudinary files failed — they stay", error);
          return [];
        })
      : [],
    r2
      ? collect(r2, storeIds).catch((error) => {
          console.error("[media] listing a store's R2 files failed — they stay", error);
          return [];
        })
      : [],
  ]);
  return { cloudinary: cloudinaryAssets, r2: r2Keys };
}

/** Keys of the files some row (anywhere, any store) still points at. Throws on a DB error. */
async function stillReferenced<A>(provider: Provider<A>, assets: A[]) {
  const wanted = new Set(assets.map(provider.key));
  const used = new Set<string>();
  const patterns = [...new Set(assets.map(provider.pattern))];

  for (let i = 0; i < patterns.length; i += PATTERN_CHUNK) {
    const chunk = patterns.slice(i, i + PATTERN_CHUNK);
    const results = await Promise.all(MEDIA_SOURCES.map((s) => scan(provider, s, Prisma.sql`${rowText(s)} LIKE ANY(${chunk}::text[])`)));
    for (const asset of results.flat()) {
      const key = provider.key(asset);
      if (wanted.has(key)) used.add(key);
    }
  }
  return used;
}

async function purgeWith<A>(provider: Provider<A> | null, assets: A[]) {
  const result = { found: assets.length, kept: 0, deleted: 0, failed: 0 };
  if (!provider || !assets.length) return result;

  const used = await stillReferenced(provider, assets);
  const unused = assets.filter((asset) => !used.has(provider.key(asset)));
  result.kept = assets.length - unused.length;
  const removed = await provider.remove(unused);
  return { ...result, ...removed };
}

/**
 * Deleting files is off unless MEDIA_PURGE=on. While media moves from
 * Cloudinary to R2 (docs/media/r2.md) nothing may be deleted anywhere: a
 * deleted store's rows still go, its files stay where they are.
 */
export const mediaPurgeEnabled = () => process.env.MEDIA_PURGE?.trim().toLowerCase() === "on";

/**
 * Deletes the files no row points at any more. Call only after the rows are
 * gone. Each provider on its own: a failed re-check on one deletes nothing there.
 */
export async function purgeUnusedMedia(media: StoreMedia) {
  if (!mediaPurgeEnabled()) {
    console.info(`[media] deleting files is paused (MEDIA_PURGE isn't "on"): kept ${media.cloudinary.length} Cloudinary and ${media.r2.length} R2 file(s)`);
    return { cloudinary: "paused", r2: "paused" } as const;
  }
  const [cloudinary, r2] = await Promise.allSettled([
    purgeWith(cloudinaryProvider(), media.cloudinary),
    purgeWith(r2Provider(), media.r2),
  ]);
  const outcome = (name: string, settled: PromiseSettledResult<Awaited<ReturnType<typeof purgeWith>>>) => {
    if (settled.status === "fulfilled") return settled.value;
    console.error(`[media] ${name} re-check failed — none of its files deleted`, settled.reason);
    return "re-check failed";
  };
  return { cloudinary: outcome("Cloudinary", cloudinary), r2: outcome("R2", r2) };
}

/** Runs purgeUnusedMedia after the response (right away outside a request). Never throws. */
export function queueMediaPurge(media: StoreMedia) {
  if (!media.cloudinary.length && !media.r2.length) return;
  const run = () =>
    purgeUnusedMedia(media)
      .then((result) => console.info("[media] deleted store files", result))
      .catch((error) => console.error("[media] purge failed", error));
  try {
    after(run);
  } catch {
    void run();
  }
}
