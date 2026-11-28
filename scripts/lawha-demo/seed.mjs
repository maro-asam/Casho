// Casho showcase store "lawha" («لوحة»): a graphic design studio on the Casho
// Marsam theme — logos in three tiers, brand identity, social media,
// packaging and print, landing pages and apps, motion, and ready-made files
// (scripts/lawha-demo/catalog.mjs; artwork drawn by art.mjs → images.json).
//
//   node scripts/lawha-demo/seed.mjs           create the store (refuses if the slug exists)
//   node scripts/lawha-demo/seed.mjs --remove  delete the store and its owner account
//
// Own owner account, like the other showcase stores. The password is printed
// once. No orders are created. Every product is digital (no shipping). Payment:
// Vodafone Cash and InstaPay with no transfer details, so checkout never shows
// a number to pay to; no cash on delivery (nothing is delivered).

import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import argon2 from "argon2";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { BANNERS, CATEGORIES, PRODUCTS, REVIEWS, SLUG } from "./catalog.mjs";

const OWNER_EMAIL = "lawha-demo@casho.store";
const STORE_NAME = "لوحة";
const DAY = 24 * 60 * 60 * 1000;
const IMAGES = JSON.parse(await readFile(new URL("./images.json", import.meta.url), "utf8"));
const img = (key) => {
  const url = IMAGES.products?.[key] ?? IMAGES.banners?.[key] ?? IMAGES.misc?.[key];
  if (!url) throw new Error(`No image for "${key}" — run art.mjs first.`);
  return url;
};

// ─── Theme: Casho Marsam as it ships (the design file, light and dark) ───────

const THEME_CONFIG = {
  presetId: "marsam",
  sectionOverrides: {
    home: {
      showOfferStrip: true,
      showUrgency: true,
      showSocialProof: true,
    },
  },
  sectionContent: {
    offerStrip: {
      items: ["مواعيد تسليم مكتوبة على كل خدمة", "تعديلات لحد ما تبقى راضي", "الملفات بتتسلّم أونلاين على صفحة طلبك", "اكتب فكرتك مع الطلب ونكمّل واتساب", "ملفات جاهزة تنزل فورًا"],
    },
    urgency: {
      headline: "عروض الشهر على باقات مختارة",
      showStockBadge: false,
    },
    socialProof: {
      headline: "الاستوديو بالأرقام",
      stats: [
        { icon: "", value: "+٣٢٠", label: "مشروع اتسلّم" },
        { icon: "", value: "٨", label: "سنين في التصميم" },
        { icon: "", value: "٤٫٩", label: "متوسط تقييم العملاء" },
        { icon: "", value: "٥ أيام", label: "متوسط تسليم الشعار" },
      ],
    },
    whyChooseUs: {
      headline: "ليه تشتغل معانا؟",
      cards: [
        { icon: "⏱️", title: "مواعيد مكتوبة", description: "كل خدمة مكتوب عليها مدة التسليم وعدد التعديلات قبل ما تطلب، ومن غير مفاجآت." },
        { icon: "🧭", title: "اتجاهات مختلفة فعلًا", description: "المقترحات بتبقى أفكار مختلفة، مش نفس الفكرة بألوان تانية." },
        { icon: "📁", title: "ملفات مترتبة", description: "بتستلم كل الصيغ في فولدرات واضحة: للطباعة، للسوشيال، وملفات المصدر." },
        { icon: "💬", title: "إنت معانا في كل خطوة", description: "بنكمّل البريف معاك على واتساب، وبتوافق على كل مرحلة قبل اللي بعدها." },
      ],
    },
    testimonials: {
      headline: "بيقولوا إيه عن شغلنا",
      items: REVIEWS.filter(([, , rating]) => rating === 5)
        .slice(0, 8)
        .map(([, name, rating, , text]) => ({ name, text, rating })),
    },
    aboutBrand: {
      headline: "استوديو صغير بيرسم براندات كبيرة",
      text: "«لوحة» استوديو تصميم في القاهرة: بنعمل شعارات وهويات بصرية وسوشيال ميديا وتغليف وواجهات لمشاريع لسه بتبدأ وبراندات عايزة تكبر. بنبدأ دايمًا بأسئلة عن نشاطك وجمهورك، وبنقدملك أفكار مختلفة، ونفضل معاك لحد ما الملف النهائي يبقى في إيدك.",
      image: img("about"),
      ctaText: "اعرف أكتر عننا",
    },
    newsletter: {
      headline: "عندك فكرة؟ خلّينا نرسمها.",
      subheadline: "ابعتلنا فكرتك على واتساب، ونرجعلك بخطة وسعر في نفس اليوم.",
      ctaText: "ابدأ مشروعك على واتساب",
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
        name: "لوحة — متجر تجريبي",
        password: hash,
        passwordAlgo: "argon2id",
        businessType: "خدمات تصميم",
        emailVerified: true,
        mustVerifyEmail: false,
      },
      select: { id: true },
    }));
  await prisma.user.update({ where: { id: owner.id }, data: { password: hash, passwordAlgo: "argon2id" } });

  const storeId = randomUUID();
  const catIds = Object.fromEntries(CATEGORIES.map((c) => [c.key, randomUUID()]));
  const productIds = Object.fromEntries(PRODUCTS.map((p) => [p.slug, randomUUID()]));
  const methods = ["vodafone_cash", "instapay"];
  // The deals band's timer: the end of next week, so it reads as a real offer.
  const offerEnds = new Date(now + 9 * DAY);
  THEME_CONFIG.sectionContent.urgency.timerEndDate = offerEnds.toISOString();
  THEME_CONFIG.sectionContent.urgency.timerLabel = "العرض بيخلص بعد";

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
          businessCategory: "خدمات تصميم",
          paymentMethods: methods,
          settings: {
            create: {
              themeId: "marsam",
              themeConfig: THEME_CONFIG,
              fontId: "ibm-plex-sans-arabic",
              navbarVariant: "default",
              storeLanguage: "ar",
              description:
                "«لوحة» استوديو تصميم جرافيك: شعارات وهويات بصرية وسوشيال ميديا وتغليف وواجهات وموشن، وملفات جاهزة للتحميل. ده متجر تجريبي من كاشو لعرض ثيم «كاشو مَرسم»: الخدمات وتفاصيلها واقعية، بس الطلبات منه مش هتتنفّذ.",
              announcementText: "متجر تجريبي من كاشو — الطلبات مش هتتنفّذ | مدة التسليم والتعديلات مكتوبة على كل خدمة | اكتب فكرتك مع الطلب",
              seoTitle: "لوحة — استوديو تصميم (متجر تجريبي)",
              seoDescription: "متجر تجريبي من كاشو لعرض ثيم «كاشو مَرسم»: خدمات تصميم شعارات وهوية بصرية وسوشيال ميديا وتغليف وواجهات، وقوالب جاهزة.",
              isIndexed: false,
              emailNewOrders: false,
              emailCustomerOrders: false,
              emailStoreAlerts: false,
            },
          },
          storePaymentSettings: {
            create: {
              enabledPaymentMethods: methods,
              cashOnDeliveryEnabled: false,
              vodafoneCashEnabled: true,
              instapayEnabled: true,
              // No transfer details on purpose: a demo must never show a number to send money to.
            },
          },
        },
      });

      await tx.category.createMany({
        data: CATEGORIES.map((c, i) => ({ id: catIds[c.key], storeId, name: c.name, slug: `${SLUG}-${c.key}`, image: img(c.art), createdAt: new Date(now - (120 - i) * DAY) })),
      });

      await tx.product.createMany({
        data: PRODUCTS.map((p, i) => {
          const image = img(p.art);
          return {
            id: productIds[p.slug],
            storeId,
            categoryId: catIds[p.cat],
            name: p.name,
            slug: `${SLUG}-${p.slug}`,
            description: p.description,
            price: p.price,
            compareAtPrice: p.compareAt ?? null,
            costPrice: null,
            image,
            images: [image, ...(p.art2 ? [img(p.art2)] : [])],
            stock: 0,
            isDigital: true,
            sku: `LW-${String(i + 1).padStart(3, "0")}`,
            tags: [p.cat],
            attributes: p.attributes,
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
          image: img(b.key),
          mobileImage: img(`${b.key}-tall`),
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
