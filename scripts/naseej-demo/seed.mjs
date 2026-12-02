// Casho showcase store "naseej" («نسيج»): an everyday clothing brand — linen
// and cotton for women and men — on the Casho Hendam theme
// (scripts/naseej-demo/catalog.mjs).
//
//   node scripts/naseej-demo/seed.mjs           create the store (refuses if the slug exists)
//   node scripts/naseej-demo/seed.mjs --remove  delete the store and its owner account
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
import { BANNERS, CATEGORIES, PRODUCTS, REVIEWS, SLUG, STORE_PHOTOS, portrait, tall, wide } from "./catalog.mjs";

const OWNER_EMAIL = "naseej-demo@casho.store";
const STORE_NAME = "نسيج";
const DAY = 24 * 60 * 60 * 1000;

/** Arabic-Indic digits, like the rest of the store. */
const ar = (n) => n.toLocaleString("ar-EG");

/** A product photo: [unsplash id, focal point, zoom] → the 3:4 crop. */
const photo = ([id, fp, z]) => portrait(id, fp, z);

// ─── Theme: Casho Hendam as it ships (white, stone and slate; light and dark) ──

const THEME_CONFIG = {
  presetId: "hendam",
  sectionOverrides: {
    home: {
      showOfferStrip: true,
      showHeroBanner: true,
      showUrgency: true,
      showSocialProof: true,
      showAboutBrand: true,
    },
  },
  sectionContent: {
    offerStrip: {
      items: ["كتان وقطن طبيعي", "مقاسات من XS لـ XXL", "الدفع عند الاستلام", "استبدال خلال ١٤ يوم", "شحن لكل المحافظات"],
    },
    collections: {
      items: [
        { name: "فساتين الصيف", image: portrait(STORE_PHOTOS.collectionWomen[0], STORE_PHOTOS.collectionWomen[1], 1, 1400), link: `${SLUG}-dresses` },
        { name: "رجالي", image: portrait(STORE_PHOTOS.collectionMen[0], STORE_PHOTOS.collectionMen[1], 1, 1400), link: `${SLUG}-men` },
      ],
    },
    urgency: {
      headline: "خصومات الموسم على قطع مختارة",
      showStockBadge: true,
    },
    heroBanner: {
      backgroundImage: wide(STORE_PHOTOS.heroBanner[0], STORE_PHOTOS.heroBanner[1]),
      headline: "جينز بيحلى مع الوقت",
      subheadline: "جاكت جينز قطن تقيل بجيبين على الصدر، فوق تيشيرت أو قميص كتان من الخريف للربيع.",
      buttonText: "شوف الجاكت",
      buttonLink: `/products/${SLUG}-men-denim-jacket`,
      textAlign: "right",
      overlayOpacity: 35,
    },
    socialProof: {
      headline: "نسيج بالأرقام",
      stats: [
        { icon: "🧵", value: ar(PRODUCTS.length), label: "قطعة في الكوليكشن" },
        { icon: "📏", value: "XS – XXL", label: "مقاسات حريمي ورجالي" },
        { icon: "🔁", value: "١٤ يوم", label: "للاستبدال" },
        { icon: "🚚", value: ar(27), label: "محافظة بنوصلها" },
      ],
    },
    whyChooseUs: {
      headline: "ليه تلبس من نسيج؟",
      cards: [
        { icon: "🌿", title: "خامات طبيعية", description: "كتان وقطن بيتنفّسوا في الحر، والخامة مكتوبة على كل قطعة." },
        { icon: "📏", title: "مقاسك مظبوط", description: "جدول مقاسات على كل قطعة، و«اعرف مقاسك» بطولك ووزنك." },
        { icon: "🔁", title: "استبدال سهل", description: "المقاس مش مظبوط؟ استبدله خلال ١٤ يوم من الاستلام." },
        { icon: "💬", title: "اسألنا قبل ما تطلب", description: "محتار في المقاس أو اللون؟ ابعتلنا على واتساب ونساعدك." },
      ],
    },
    testimonials: {
      headline: "بيقولوا إيه عن نسيج",
      items: REVIEWS.filter(([, , rating]) => rating === 5)
        .slice(0, 8)
        .map(([, name, rating, , text]) => ({ name, text, rating })),
    },
    aboutBrand: {
      headline: "لبس بسيط بيعيش معاك",
      text: "«نسيج» براند ملابس يومية بيشتغل على الكتان والقطن: قطع بسيطة بقَصّات مريحة وألوان هادية، بتتلبس بأكتر من طريقة وبتفضل حلوة بعد غسيل كتير. بنصمم ونخيّط في مصر على دفعات صغيرة، وكل قطعة مكتوب عليها خامتها وطريقة العناية بيها.",
      image: portrait(STORE_PHOTOS.about[0], STORE_PHOTOS.about[1], 1, 1000),
      ctaText: "اعرف حكايتنا",
    },
    newsletter: {
      headline: "الكوليكشن الجديد يوصلك الأول",
      subheadline: "ابعتلنا على واتساب وهنقولك أول ما تنزل قطع جديدة أو خصومات.",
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
        name: "نسيج — متجر تجريبي",
        password: hash,
        passwordAlgo: "argon2id",
        businessType: "ملابس وأزياء",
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
          businessCategory: "ملابس وأزياء",
          paymentMethods: methods,
          settings: {
            create: {
              themeId: "hendam",
              themeConfig: THEME_CONFIG,
              fontId: "ibm-plex-sans-arabic",
              navbarVariant: "default",
              storeLanguage: "ar",
              shippingPrice: 6000,
              description:
                "«نسيج» براند ملابس يومية حريمي ورجالي من الكتان والقطن: فساتين وقمصان وبناطيل وجواكت بقَصّات مريحة وألوان هادية. ده متجر تجريبي من كاشو لعرض ثيم «كاشو هِندام»، والطلبات منه مش هتتنفّذ.",
              announcementText: "متجر تجريبي من كاشو — الطلبات مش هتتنفّذ | كوليكشن الصيف نزل | استبدال خلال ١٤ يوم",
              seoTitle: "نسيج — ملابس كتان وقطن (متجر تجريبي)",
              seoDescription: "متجر تجريبي من كاشو لعرض ثيم «كاشو هِندام»: فساتين وقمصان وبناطيل وجواكت حريمي ورجالي من الكتان والقطن.",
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
          { storeId, name: "القاهرة والجيزة", price: 6000, estimatedDays: 2, sortOrder: 0 },
          { storeId, name: "الإسكندرية والدلتا", price: 7000, estimatedDays: 3, sortOrder: 1 },
          { storeId, name: "القناة والصعيد", price: 8500, estimatedDays: 4, sortOrder: 2 },
        ],
      });

      await tx.category.createMany({
        data: CATEGORIES.map((c, i) => ({ id: catIds[c.key], storeId, name: c.name, slug: `${SLUG}-${c.key}`, image: portrait(c.photo[0], c.photo[1], 1, 900), createdAt: new Date(now - (120 - i) * DAY) })),
      });

      await tx.product.createMany({
        data: PRODUCTS.map((p, i) => {
          const images = p.photos.map(photo);
          return {
            id: productIds[p.slug],
            storeId,
            categoryId: catIds[p.cat],
            name: p.name,
            slug: `${SLUG}-${p.slug}`,
            description: p.description,
            price: p.price,
            compareAtPrice: p.compareAt ?? null,
            costPrice: Math.round(p.price * 0.55),
            image: images[0],
            images,
            stock: p.stock,
            lowStockThreshold: 3,
            sku: `NS-${String(i + 1).padStart(3, "0")}`,
            tags: [p.cat],
            colors: p.colors ?? [],
            sizes: p.sizes ?? [],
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
          mobileImage: tall(b.tall[0], b.tall[1]),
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
