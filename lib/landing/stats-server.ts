import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { REAL_ORDERS, REAL_PRODUCTS } from "@/lib/demo-data/where";
import { landingStats, type LandingStat } from "./stats";

/** Casho's own accounts (demo stores' owners) end in @casho.store; their stores never count. */
const REAL_MERCHANT = { user: { NOT: { email: { endsWith: "@casho.store" } } } } as const;

async function loadRaw() {
  const [stores, products, orders] = await Promise.all([
    prisma.store.count({ where: REAL_MERCHANT }),
    prisma.product.count({ where: { AND: [REAL_PRODUCTS, { store: REAL_MERCHANT }] } }),
    prisma.order.aggregate({
      where: { AND: [REAL_ORDERS, { store: REAL_MERCHANT }, { status: { not: "CANCELED" } }] },
      _count: { _all: true },
      _sum: { total: true },
    }),
  ]);
  return { stores, products, orders: orders._count._all, salesPiasters: orders._sum.total ?? 0 };
}

const cachedRaw = unstable_cache(loadRaw, ["landing-stats"], { revalidate: 3600 });

/** The landing's live numbers (cached for an hour). Never throws: no numbers on failure. */
export async function getLandingStats(): Promise<LandingStat[]> {
  try {
    return landingStats(await cachedRaw());
  } catch (error) {
    console.error("[landing] failed to load stats", error);
    return [];
  }
}
