// Creates the 11 demo stores of catalog.mjs, one per theme that had no example
// on casho.store/themes. Run it with the database the stores should live in:
//
//   node scripts/theme-demos/seed.mjs                    create them all (one that exists already is skipped)
//   node scripts/theme-demos/seed.mjs --only rokn,baqala only these slugs
//   node scripts/theme-demos/seed.mjs --remove           delete the stores and their owner accounts (or --only …)
//
// Each store has its own owner account (<slug>-demo@casho.store, never a real
// user) with a random password that isn't kept: to work in one, reset it from
// the admin. A slug a merchant already has is never touched. No orders or
// reviews are created, search engines are kept out and emails are off.

import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import argon2 from "argon2";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { DEMOS } from "./catalog.mjs";

const DAY = 24 * 60 * 60 * 1000;
const args = process.argv.slice(2);
const only = args.includes("--only") ? (args[args.indexOf("--only") + 1] ?? "").split(",") : null;
const ownerEmail = (slug) => `${slug}-demo@casho.store`;

function photo(ref, w, h) {
  if (/^(\/|https?:)/.test(ref)) return ref;
  const [id, crop = "crop=entropy"] = ref.split("|");
  return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&${crop}&q=80`;
}
const wide = (ref) => photo(ref.wide ?? ref, 2000, 1100);
const tall = (ref) => photo(ref.tall ?? ref, 900, 1200);

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 20_000 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function remove({ slug: SLUG }) {
  const OWNER_EMAIL = ownerEmail(SLUG);
  const store = await prisma.store.findUnique({ where: { slug: SLUG }, select: { id: true, user: { select: { id: true, email: true } } } });
  if (!store) return console.log(`No store at "${SLUG}".`);
  if (store.user.email !== OWNER_EMAIL) throw new Error(`"${SLUG}" belongs to ${store.user.email}, not the demo account. Not touching it.`);
  const storeId = store.id;
  const byStore = { storeId };
  const byStoreProduct = { product: { storeId } };
  // Same order as deleteStoreTree (lib/admin/deletion.ts): RESTRICT children first.
  await prisma.$transaction(
    async (tx) => {
      await tx.showcaseSite.deleteMany({ where: byStore });
      await tx.suggestedOrder.deleteMany({ where: byStore });
      await tx.cartItem.deleteMany({ where: { OR: [byStore, byStoreProduct] } });
      await tx.posReturn.deleteMany({ where: byStore });
      await tx.posReturnItem.deleteMany({ where: byStoreProduct });
      await tx.orderItem.deleteMany({ where: { OR: [{ order: byStore }, byStoreProduct] } });
      await tx.order.deleteMany({ where: byStore });
      await tx.stockMovement.deleteMany({ where: { OR: [byStore, byStoreProduct] } });
      await tx.purchaseOrderItem.deleteMany({ where: { OR: [byStore, byStoreProduct] } });
      await tx.stockTransferItem.deleteMany({ where: { OR: [byStore, byStoreProduct] } });
      await tx.inventoryAdjustmentItem.deleteMany({ where: { OR: [byStore, byStoreProduct] } });
      await tx.stockTransfer.deleteMany({ where: byStore });
      await tx.posShift.deleteMany({ where: byStore });
      await tx.product.deleteMany({ where: byStore });
      await tx.category.deleteMany({ where: byStore });
      await tx.banner.deleteMany({ where: byStore });
      await tx.visit.deleteMany({ where: byStore });
      await tx.storeSettings.deleteMany({ where: byStore });
      await tx.balanceTransaction.deleteMany({ where: byStore });
      await tx.store.delete({ where: { id: storeId } });
      const others = await tx.store.count({ where: { userId: store.user.id } });
      if (others === 0) await tx.user.delete({ where: { id: store.user.id } });
    },
    { timeout: 60_000 },
  );
  console.log(`Removed "${SLUG}", the demo account and its example card.`);
}

async function create(demo) {
  const { slug, theme, name, field, categories, products, banners } = demo;
  const email = ownerEmail(slug);
  const existing = await prisma.store.findUnique({ where: { slug }, select: { user: { select: { email: true } } } });
  if (existing) return console.log(existing.user.email === email ? `"${slug}" is already there.` : `SKIPPED "${slug}": a merchant has this slug. Give the demo another one in catalog.mjs and lib/themes-catalog/catalog.ts.`);

  const plan = await prisma.plan.findFirst({ where: { key: "PLATINUM" }, select: { id: true } });
  const password = await argon2.hash(randomBytes(24).toString("base64url"), { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4 });
  const now = Date.now();
  const storeId = randomUUID();
  const catIds = Object.fromEntries(categories.map(([key]) => [key, randomUUID()]));

  await prisma.$transaction(
    async (tx) => {
      const owner = await tx.user.upsert({
        where: { email },
        create: { email, name: `${name} — متجر تجريبي`, password, passwordAlgo: "argon2id", businessType: field, emailVerified: true, mustVerifyEmail: false },
        update: {},
        select: { id: true },
      });
      await tx.store.create({
        data: {
          id: storeId,
          name,
          slug,
          userId: owner.id,
          subscriptionStatus: "ACTIVE",
          subscriptionEndsAt: new Date(now + 365 * DAY),
          autoRenew: false,
          planSelected: true,
          ...(plan && { planId: plan.id }),
          onboardingCompleted: true,
          businessCategory: field,
          settings: {
            create: {
              themeId: theme,
              // No invented reviews on a demo: the testimonials section stays off.
              themeConfig: { presetId: theme, sectionOverrides: { home: { showTestimonials: false } } },
              fontId: "cairo",
              storeLanguage: "ar",
              shippingPrice: demo.digital ? 0 : 5000,
              description: `${demo.about} ده متجر تجريبي من كاشو: الأسعار والصور توضيحية، والطلبات منه مش هتتنفّذ.`,
              announcementText: "متجر تجريبي من كاشو، والطلبات منه مش هتتنفّذ",
              seoTitle: `${name} — ${demo.seo} (متجر تجريبي)`,
              seoDescription: `متجر تجريبي من كاشو: ${demo.seo}.`,
              isIndexed: false,
              emailNewOrders: false,
              emailCustomerOrders: false,
              emailStoreAlerts: false,
            },
          },
        },
      });
      await tx.category.createMany({
        data: categories.map(([key, label, image], i) => ({ id: catIds[key], storeId, name: label, slug: key, image: photo(image, 800, 800), createdAt: new Date(now - (90 - i) * DAY) })),
      });
      await tx.product.createMany({
        data: products.map((p, i) => {
          const images = p.images.map((ref) => photo(ref, 1000, 1000));
          return {
            storeId,
            categoryId: catIds[p.cat],
            name: p.name,
            slug: `${slug}-${p.slug}`,
            description: p.description,
            price: p.price,
            compareAtPrice: p.compareAt ?? null,
            image: images[0],
            images,
            brand: p.brand ?? null,
            stock: p.stock,
            sizes: p.sizes ?? [],
            colors: p.colors ?? [],
            attributes: p.attributes ?? [],
            isDigital: Boolean(demo.digital),
            isActive: true,
            isFeatured: Boolean(p.featured),
            createdAt: new Date(now - p.age * DAY - i * 60_000),
          };
        }),
      });
      await tx.banner.createMany({
        data: banners.map(([ref, title, subtitle, ctaLabel, cat], i) => ({
          storeId, title, subtitle: subtitle || null, ctaLabel: ctaLabel || null, image: wide(ref), mobileImage: tall(ref), position: i, linkType: "CATEGORY", linkCategoryId: catIds[cat],
        })),
      });
      if (!demo.digital) {
        await tx.shippingMethod.createMany({
          data: [
            { storeId, name: "القاهرة والجيزة", price: 5000, estimatedDays: 2, sortOrder: 0 },
            { storeId, name: "باقي المحافظات", price: 7500, estimatedDays: 5, sortOrder: 1 },
          ],
        });
      }
    },
    { timeout: 60_000 },
  );
  console.log(`Created "${slug}" (${theme}): ${categories.length} categories, ${products.length} products, ${banners.length} banners.`);
}

const picked = DEMOS.filter((d) => !only || only.includes(d.slug));
try {
  for (const demo of picked) await (args.includes("--remove") ? remove(demo) : create(demo));
} finally {
  await prisma.$disconnect();
  await pool.end();
}
