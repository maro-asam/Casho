// Casho showcase store "fiyonka" («فيونكة»): a gift shop — boxes, flowers,
// chocolate, candles, accessories, birthdays, Christmas and Ramadan — on the
// Casho Farha theme (scripts/fiyonka-demo/catalog.mjs).
//
//   node scripts/fiyonka-demo/seed.mjs           create the store (refuses if the slug exists)
//   node scripts/fiyonka-demo/seed.mjs --remove  delete the store and its owner account
//
// Own owner account, like the other showcase stores (a second store on a real
// account would replace its real one in the dashboard). The password is printed
// once. No orders are created. Payment: cash on delivery, plus Vodafone Cash and
// InstaPay with no transfer details, so checkout never shows a number to pay to.

import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import argon2 from "argon2";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { BANNERS, CATEGORIES, PRODUCTS, REVIEWS, SLUG, STORE_PHOTOS, box, portrait, square, wide } from "./catalog.mjs";

const OWNER_EMAIL = "fiyonka-demo@casho.store";
const STORE_NAME = "فيونكة";
const DAY = 24 * 60 * 60 * 1000;

/** Arabic-Indic digits, like the rest of the store. */
const ar = (n) => n.toLocaleString("ar-EG");

// ─── Theme: Casho Farha as it ships (paper, wine and the ribbon; light and dark) ──

const THEME_CONFIG = {
  presetId: "farha",
  sectionOverrides: {
    home: {
      showOfferStrip: true,
      showCollections: true,
      showUrgency: true,
      showHeroBanner: true,
      showAboutBrand: true,
    },
  },
  sectionContent: {
    offerStrip: {
      items: ["تغليف هدايا ببلاش", "كارت برسالتك بخط اليد", "توصيل في نفس اليوم في القاهرة والجيزة", "الدفع عند الاستلام", "بنبعتلك صورة الهدية قبل ما تخرج"],
    },
    collections: {
      items: [
        { name: "حفلة عيد ميلاد في بوكس", image: portrait(STORE_PHOTOS.collectionBirthday[0], STORE_PHOTOS.collectionBirthday[1], 1400), link: `${SLUG}-birthday` },
        { name: "شموع وريحة حلوة للبيت", image: portrait(STORE_PHOTOS.collectionCandles[0], STORE_PHOTOS.collectionCandles[1], 1400), link: `${SLUG}-candles` },
      ],
    },
    urgency: {
      headline: "عروض على هدايا مختارة",
      showStockBadge: true,
    },
    heroBanner: {
      backgroundImage: wide(STORE_PHOTOS.heroBanner[0], STORE_PHOTOS.heroBanner[1]),
      headline: "رمضان قرّب",
      subheadline: "فوانيس وأطقم ديكور وبوكسات تمر تتهادى للعيلة والجيران. اطلب بدري واستلم قبل أول يوم.",
      buttonText: "هدايا رمضان",
      buttonLink: `/categories/${SLUG}-ramadan`,
      textAlign: "right",
      overlayOpacity: 40,
    },
    whyChooseUs: {
      headline: "ليه تهادي من فيونكة؟",
      cards: [
        { icon: "🎀", title: "تغليف ببلاش", description: "كل هدية بتتغلف بإيدينا بشريطة ستان، من غير أي مصاريف زيادة." },
        { icon: "💌", title: "كارت بخط اليد", description: "اكتب رسالتك في صفحة الهدية، وبنكتبها على كارت يتبعت معاها." },
        { icon: "📸", title: "صورة قبل ما تخرج", description: "بنبعتلك صورة الهدية متغلفة على واتساب قبل التوصيل." },
        { icon: "🚚", title: "في ميعاد المناسبة", description: "توصيل في نفس اليوم في القاهرة والجيزة، ولكل المحافظات خلال ٣ أيام." },
      ],
    },
    testimonials: {
      headline: "بيقولوا إيه عن فيونكة",
      items: REVIEWS.filter(([, , rating, title]) => rating === 5 && title)
        .slice(0, 8)
        .map(([, name, rating, , text]) => ({ name, text, rating })),
    },
    aboutBrand: {
      headline: "كل هدية بتتغلف بإيدينا",
      text: "«فيونكة» محل هدايا صغير في القاهرة بدأ من ترابيزة تغليف في البيت. بنختار كل حاجة بنفسنا — الورد الصبح، والشوكولاتة من ورش صغيرة — وبنغلف كل هدية بإيدينا ونكتب الكارت بخط اليد. هدفنا بسيط: إن الهدية توصل في ميعادها، والكارت يقول اللي انت عايز تقوله.",
      image: portrait(STORE_PHOTOS.about[0], STORE_PHOTOS.about[1], 1000),
      ctaText: "اعرف حكايتنا",
    },
    newsletter: {
      headline: "المناسبات الجاية توصلك الأول",
      subheadline: "ابعتلنا على واتساب ونفكّرك قبل كل مناسبة، وأول ما ينزل بوكس جديد.",
    },
  },
};

// ─── Run ─────────────────────────────────────────────────────────────────────

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 20_000 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function remove() {
  const store = await prisma.store.findUnique({ where: { slug: SLUG }, select: { id: true, user: { select: { id: true, email: true } } } });
  if (!store) return console.log(`No store at "${SLUG}".`);
  if (store.user.email !== OWNER_EMAIL) throw new Error(`"${SLUG}" belongs to ${store.user.email}, not the demo account. Not touching it.`);
  const storeId = store.id;
  const byStore = { storeId };
  const byStoreProduct = { product: { storeId } };
  // Same order as deleteStoreTree (lib/admin/deletion.ts): RESTRICT children first.
  await prisma.$transaction(
    async (tx) => {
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
      await tx.productReview.deleteMany({ where: byStore });
      await tx.product.deleteMany({ where: byStore });
      await tx.category.deleteMany({ where: byStore });
      await tx.banner.deleteMany({ where: byStore });
      await tx.visit.deleteMany({ where: byStore });
      await tx.shippingMethod.deleteMany({ where: byStore });
      await tx.storePaymentSettings.deleteMany({ where: byStore });
      await tx.storeSettings.deleteMany({ where: byStore });
      await tx.balanceTransaction.deleteMany({ where: byStore });
      await tx.store.delete({ where: { id: storeId } });
      const others = await tx.store.count({ where: { userId: store.user.id } });
      if (others === 0) {
        await tx.session.deleteMany({ where: { userId: store.user.id } });
        await tx.user.delete({ where: { id: store.user.id } });
      }
    },
    { timeout: 60_000 },
  );
  console.log(`Removed "${SLUG}" and the demo account.`);
}

async function create() {
  if (await prisma.store.findUnique({ where: { slug: SLUG }, select: { id: true } })) {
    throw new Error(`A store already lives at "${SLUG}". Run with --remove first.`);
  }
  const taken = await prisma.product.findMany({ where: { slug: { in: PRODUCTS.map((p) => `${SLUG}-${p.slug}`) } }, select: { slug: true } });
  if (taken.length) throw new Error(`Product slugs already taken: ${taken.map((t) => t.slug).join(", ")}`);

  const plan = await prisma.plan.findFirst({ where: { key: "PLATINUM" }, select: { id: true } });
  const password = randomBytes(12).toString("base64url");
  const hash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4 });
  const now = Date.now();
  const yearOut = new Date(now + 365 * DAY);

  const owner =
    (await prisma.user.findUnique({ where: { email: OWNER_EMAIL }, select: { id: true } })) ??
    (await prisma.user.create({
      data: {
        email: OWNER_EMAIL,
        name: "فيونكة — متجر تجريبي",
        password: hash,
        passwordAlgo: "argon2id",
        businessType: "هدايا ومناسبات",
        emailVerified: true,
        mustVerifyEmail: false,
      },
      select: { id: true },
    }));
  await prisma.user.update({ where: { id: owner.id }, data: { password: hash, passwordAlgo: "argon2id" } });

  const storeId = randomUUID();
  const catIds = Object.fromEntries(CATEGORIES.map((c) => [c.key, randomUUID()]));
  const productIds = Object.fromEntries(PRODUCTS.map((p) => [p.slug, randomUUID()]));
  const methods = ["cash_on_delivery", "vodafone_cash", "instapay"];

  await prisma.$transaction(
    async (tx) => {
      await tx.store.create({
        data: {
          id: storeId,
          name: STORE_NAME,
          slug: SLUG,
          userId: owner.id,
          subscriptionStatus: "ACTIVE",
          subscriptionEndsAt: yearOut,
          autoRenew: false,
          planSelected: true,
          ...(plan && { planId: plan.id }),
          onboardingCompleted: true,
          businessCategory: "هدايا ومناسبات",
          paymentMethods: methods,
          settings: {
            create: {
              themeId: "farha",
              themeConfig: THEME_CONFIG,
              fontId: "cairo",
              navbarVariant: "default",
              storeLanguage: "ar",
              shippingPrice: 6000,
              description:
                "«فيونكة» محل هدايا: بوكسات متغلفة، ورد طازة، شوكولاتة، شموع وإكسسوارات، وهدايا لكل مناسبة مع كارت برسالتك. ده متجر تجريبي من كاشو لعرض ثيم «كاشو فَرحة»، والطلبات منه مش هتتنفّذ.",
              announcementText: "متجر تجريبي من كاشو — الطلبات مش هتتنفّذ | كارت إهداء مع كل هدية | توصيل في نفس اليوم في القاهرة",
              seoTitle: "فيونكة — هدايا لكل مناسبة (متجر تجريبي)",
              seoDescription: "متجر تجريبي من كاشو لعرض ثيم «كاشو فَرحة»: بوكسات هدايا، ورد، شوكولاتة، شموع، إكسسوارات وهدايا الكريسماس ورمضان.",
              isIndexed: false,
              emailNewOrders: false,
              emailCustomerOrders: false,
              emailStoreAlerts: false,
            },
          },
          storePaymentSettings: {
            create: {
              enabledPaymentMethods: methods,
              cashOnDeliveryEnabled: true,
              vodafoneCashEnabled: true,
              instapayEnabled: true,
              // No transfer details on purpose: a demo must never show a number to send money to.
            },
          },
        },
      });

      await tx.shippingMethod.createMany({
        data: [
          { storeId, name: "القاهرة والجيزة — نفس اليوم", price: 6000, estimatedDays: 1, sortOrder: 0 },
          { storeId, name: "الإسكندرية والدلتا", price: 7500, estimatedDays: 2, sortOrder: 1 },
          { storeId, name: "القناة والصعيد", price: 9000, estimatedDays: 3, sortOrder: 2 },
        ],
      });

      await tx.category.createMany({
        data: CATEGORIES.map((c, i) => ({ id: catIds[c.key], storeId, name: c.name, slug: `${SLUG}-${c.key}`, image: square(c.photo[0], c.photo[1], 1, 900), createdAt: new Date(now - (120 - i) * DAY) })),
      });

      await tx.product.createMany({
        data: PRODUCTS.map((p, i) => {
          const images = [square(p.photo[0], p.photo[1]), square(p.photo[0], p.photo[1], 1.8)];
          return {
            id: productIds[p.slug],
            storeId,
            categoryId: catIds[p.cat],
            name: p.name,
            slug: `${SLUG}-${p.slug}`,
            description: p.description,
            price: p.price,
            compareAtPrice: p.compareAt ?? null,
            costPrice: Math.round(p.price * 0.5),
            image: images[0],
            images,
            stock: p.stock,
            lowStockThreshold: 3,
            sku: `FY-${String(i + 1).padStart(3, "0")}`,
            tags: [p.cat],
            colors: p.colors ?? [],
            sizes: [],
            attributes: p.attributes,
            weight: p.kg,
            isActive: true,
            isFeatured: Boolean(p.featured),
            createdAt: new Date(now - p.age * DAY - i * 60_000),
          };
        }),
      });

      await tx.banner.createMany({
        data: BANNERS.map((b, i) => ({
          storeId,
          title: b.title,
          subtitle: b.subtitle,
          ctaLabel: b.cta,
          image: wide(b.wide[0], b.wide[1]),
          mobileImage: box(b.box[0], b.box[1]),
          position: i,
          ...(b.link.product ? { linkType: "PRODUCT", linkProductId: productIds[b.link.product] } : { linkType: "CATEGORY", linkCategoryId: catIds[b.link.category] }),
        })),
      });

      await tx.productReview.createMany({
        data: REVIEWS.map(([slug, customerName, rating, title, content], i) => ({
          productId: productIds[slug],
          storeId,
          customerName,
          rating,
          title,
          content,
          verifiedPurchase: false,
          reviewDate: new Date(now - (2 + i * 3) * DAY),
        })),
      });
    },
    { timeout: 60_000 },
  );

  console.log(`Created "${SLUG}": ${CATEGORIES.length} categories, ${PRODUCTS.length} products, ${BANNERS.length} banners, ${REVIEWS.length} reviews.`);
  console.log(`Owner login: ${OWNER_EMAIL} / ${password}`);
}

try {
  await (process.argv.includes("--remove") ? remove() : create());
} finally {
  await prisma.$disconnect();
  await pool.end();
}
