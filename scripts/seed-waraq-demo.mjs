// Casho Waraq showcase store: a stationery shop and bookshop with a
// real-looking catalog (photos from Unsplash), notebooks, pens, colors, office
// supplies, bags and books — the books carry author / publisher / pages in
// their «خصائص مخصصة», so the theme's book look shows — banners, reviews and
// section copy, rendered with the `waraq` theme at waraq.<root domain>.
// The authors, publishers and titles are made up for the demo.
//
//   node scripts/seed-waraq-demo.mjs            create it (refuses if the slug exists)
//   node scripts/seed-waraq-demo.mjs --remove   delete the store and its owner account
//
// Its own owner account (never attached to a real user). The password is
// printed once. No orders are created, so platform stats stay untouched.

import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import argon2 from "argon2";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const SLUG = "waraq";
const OWNER_EMAIL = "waraq-demo@casho.store";
const DAY = 24 * 60 * 60 * 1000;

const img = (id, w = 1000) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80`;
const wide = (id) => `https://images.unsplash.com/photo-${id}?w=1600&h=1100&fit=crop&crop=entropy&q=80`;
const tall = (id) => `https://images.unsplash.com/photo-${id}?w=900&h=1100&fit=crop&crop=entropy&q=80`;
const a = (pairs) => pairs.map(([key, value]) => ({ key, value }));

// ─── Catalog ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { key: "notebooks", name: "كشاكيل ودفاتر", image: img("1531346878377-a5be20888e57", 700) },
  { key: "pens", name: "أقلام", image: img("1585336261022-680e295ce3fe", 700) },
  { key: "colors", name: "ألوان ورسم", image: img("1513542789411-b6a5d4f31634", 700) },
  { key: "office", name: "أدوات مكتبية", image: img("1456735190827-d1262f71b8a3", 700) },
  { key: "books", name: "كتب وروايات", image: img("1495446815901-a7297e633e8d", 700) },
  { key: "bags", name: "شنط مدرسية", image: img("1491637639811-60e2756cc1c7", 700) },
];

// price / compareAt in EGP (whole pounds), weight in kg, age in days.
const PRODUCTS = [
  { slug: "spiral-a4", cat: "notebooks", featured: true, age: 3, name: "كشكول سلك A4 ‏١٠٠ ورقة", price: 65, compareAt: 80, stock: 120, weight: 0.4, brand: "ورق",
    images: ["1531346878377-a5be20888e57"],
    attributes: a([["عدد الأوراق", "100 ورقة"], ["المقاس", "A4"], ["نوع الورق", "مسطر ٧٠ جرام"]]),
    description: "كشكول سلك بغلاف كرتون مقوّى وورق مسطّر ٧٠ جرام ما بيشفّش الحبر." },
  { slug: "dotted-journal", cat: "notebooks", featured: true, age: 10, name: "أجندة منقّطة بغلاف جلد", price: 185, stock: 40, weight: 0.35,
    images: ["1517842645767-c639042777db", "1471107340929-a87cd0f5b5f3"],
    attributes: a([["عدد الصفحات", "192"], ["المقاس", "A5"], ["نوع الورق", "منقّط ١٠٠ جرام"]]),
    description: "أجندة A5 منقّطة للتخطيط والـ bullet journal، بشريط علامة وجيب ورا." },
  { slug: "sketchbook", cat: "notebooks", age: 30, name: "اسكتش بوك ٣٠ ورقة", price: 95, stock: 55, weight: 0.5,
    images: ["1471107340929-a87cd0f5b5f3"],
    attributes: a([["عدد الأوراق", "30 ورقة"], ["نوع الورق", "رسم ١٨٠ جرام"]]),
    description: "ورق رسم تقيل للرصاص والفحم والألوان الخشب." },
  { slug: "gel-pen", cat: "pens", featured: true, age: 6, name: "قلم جل أسود ٠.٥", price: 18, stock: 400, weight: 0.02, brand: "ورق",
    images: ["1583485088034-697b5bc54ccd"],
    attributes: a([["سُمك السن", "0.5 مم"], ["لون الحبر", "أسود"]]),
    description: "قلم جل بيكتب ناعم ويجف بسرعة." },
  { slug: "fountain-pen", cat: "pens", age: 40, name: "قلم حبر سايل كلاسيك", price: 340, compareAt: 390, stock: 14, weight: 0.05,
    images: ["1585336261022-680e295ce3fe"], colors: ["كحلي", "أسود"],
    attributes: a([["السن", "ستانلس M"], ["التعبئة", "خرطوشة + محوّل"]]),
    description: "قلم حبر سايل بجسم معدن وسن ستانلس متوسط." },
  { slug: "pencils-24", cat: "colors", featured: true, age: 8, name: "ألوان خشب ٢٤ لون", price: 120, stock: 70, weight: 0.3,
    images: ["1513542789411-b6a5d4f31634"],
    attributes: a([["العدد", "24 لون"], ["مناسب لـ", "المدرسة والرسم"]]),
    description: "ألوان خشب بسن طري وألوان مشبّعة، في علبة معدن." },
  { slug: "paint-set", cat: "colors", age: 22, name: "علبة ألوان جواش ١٢ لون", price: 150, stock: 0, weight: 0.4,
    images: ["1560421683-6856ea585c78"],
    attributes: a([["العدد", "12 لون × 12 مل"]]),
    description: "ألوان جواش مائية للمدرسة والهواية." },
  { slug: "desk-organizer", cat: "office", age: 15, name: "منظّم مكتب بخمس خانات", price: 210, stock: 25, weight: 0.6,
    images: ["1456735190827-d1262f71b8a3"],
    attributes: a([["الخامة", "معدن شبك"]]),
    description: "يلم الأقلام والورق والدباسة في مكان واحد." },
  { slug: "washi-tape", cat: "office", age: 50, name: "شرايط واشي ٦ ألوان", price: 75, stock: 90, weight: 0.1,
    images: ["1452860606245-08befc0ff44b"],
    attributes: a([["العدد", "6 بكر"], ["العرض", "15 مم"]]),
    description: "شرايط ورق ملوّنة للتزيين والتنظيم، بتتشال من غير ما تقطع الورق." },
  { slug: "school-bag", cat: "bags", featured: true, age: 12, name: "شنطة ضهر مدرسية مقاومة للمية", price: 650, compareAt: 750, stock: 18, weight: 0.9,
    images: ["1491637639811-60e2756cc1c7"], colors: ["رمادي", "كحلي"],
    attributes: a([["السعة", "22 لتر"], ["الخامة", "كانفاس مقاوم للمية"]]),
    description: "شنطة ضهر بجيب لابتوب ١٤ بوصة وحمالات مبطّنة." },
  { slug: "novel-ink", cat: "books", featured: true, age: 5, name: "رواية «رحلة الحبر»", price: 220, stock: 30, weight: 0.45,
    images: ["1543002588-bfa74002ed7e"],
    attributes: a([["المؤلف", "سلمى نور"], ["دار النشر", "دار ورق للنشر"], ["عدد الصفحات", "312"], ["نوع الغلاف", "غلاف ورقي"], ["الطبعة", "الأولى ٢٠٢٦"]]),
    description: "رواية عن بنت بتلاقي دفتر قديم في مكتبة جدها، وكل صفحة فيه بتفتح باب لحكاية جديدة." },
  { slug: "drawing-kids", cat: "books", age: 18, name: "كتاب «ارسم وتعلّم» للأطفال", price: 140, compareAt: 165, stock: 45, weight: 0.3,
    images: ["1497633762265-9d179a990aa6"],
    attributes: a([["المؤلف", "كريم صالح"], ["دار النشر", "دار ورق للنشر"], ["عدد الصفحات", "64"], ["السن المناسب", "من 5 لـ 9 سنين"]]),
    description: "خطوات بسيطة لرسم الحيوانات والعربيات والبيوت، بصفحات فاضية للتجربة." },
  { slug: "short-stories", cat: "books", age: 35, name: "مجموعة «حكايات المساء»", price: 180, stock: 22, weight: 0.4,
    images: ["1516979187457-637abb4f9353"],
    attributes: a([["المؤلف", "منى الشريف"], ["دار النشر", "بيت الحكاية"], ["عدد الصفحات", "220"], ["نوع الغلاف", "غلاف مقوّى"]]),
    description: "١٢ قصة قصيرة تتقري على مهلك قبل النوم." },
];

const BANNERS = [
  { title: "الدراسة بدأت، وعدّتك جاهزة", subtitle: "كشاكيل وأقلام وألوان وشنط، كله في طلب واحد ويوصلك لحد البيت.", cta: "جهّز عدّة المدرسة", photo: "1588072432836-e10032774350", link: { type: "CATEGORY", cat: "notebooks" } },
  { title: "مكتبة صغيرة في بيتك", subtitle: "روايات وقصص وكتب أطفال جديدة كل أسبوع.", cta: "شوف الكتب", photo: "1532012197267-da84d127e765", link: { type: "CATEGORY", cat: "books" } },
  { title: "مكتب مرتّب، شغل أحلى", subtitle: "منظّمات وأجندات وأقلام تخليك تخلّص أسرع.", cta: "أدوات المكتب", photo: "1501504905252-473c47e087f8", link: { type: "CATEGORY", cat: "office" } },
];

const REVIEWS = [
  ["spiral-a4", "نورهان سمير", 5, "الورق تقيل", "الحبر ما بيشفّش خالص، وأخدت منه ٦ لعيالي."],
  ["novel-ink", "عمر حسام", 5, null, "خلّصتها في يومين، والطباعة نضيفة."],
  ["school-bag", "دينا مجدي", 4, null, "الشنطة متينة جدًا، بس كنت أتمنى لون تالت."],
  ["pencils-24", "يوسف علي", 5, "ألوان حلوة", "الألوان مشبّعة وسنها ما بيتكسرش بسهولة."],
];

const THEME_CONFIG = {
  presetId: "waraq",
  sectionOverrides: { home: { showOfferStrip: true, showTestimonials: true } },
  sectionContent: {
    offerStrip: { items: ["توصيل مجاني فوق ٥٠٠ جنيه", "تغليف هدايا ببلاش", "خصم ١٠٪ على قوايم المدارس", "استبدال خلال ١٤ يوم"] },
    whyChooseUs: {
      headline: "ليه ورق؟",
      cards: [
        { icon: "📦", title: "كله في طلب واحد", description: "من الكشكول للشنطة، من غير لف على المكتبات." },
        { icon: "🚚", title: "توصيل سريع", description: "خلال ٢–٤ أيام لأي محافظة." },
        { icon: "🎁", title: "تغليف هدايا", description: "اكتب رسالتك وإحنا نغلّفها." },
        { icon: "↩️", title: "استبدال سهل", description: "خلال ١٤ يوم لو حاجة مش مناسبة." },
      ],
    },
    testimonials: {
      headline: "قالوا عن ورق",
      items: [
        { name: "نورهان سمير", text: "جبت قايمة المدرسة كلها في طلب واحد ووصلت تاني يوم.", rating: 5 },
        { name: "عمر حسام", text: "الكتب بتوصل متغلّفة كويس ومن غير ولا خدش.", rating: 5 },
        { name: "دينا مجدي", text: "الأجندات تجنن والأسعار معقولة.", rating: 5 },
      ],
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
        name: "ورق — متجر تجريبي",
        password: hash,
        passwordAlgo: "argon2id",
        businessType: "مكتبات وأدوات مكتبية",
        emailVerified: true,
        mustVerifyEmail: false,
      },
      select: { id: true },
    }));
  // An account left over from an earlier run gets a fresh password too.
  await prisma.user.update({ where: { id: owner.id }, data: { password: hash, passwordAlgo: "argon2id" } });

  const storeId = randomUUID();
  const catIds = Object.fromEntries(CATEGORIES.map((c) => [c.key, randomUUID()]));
  const productIds = Object.fromEntries(PRODUCTS.map((p) => [p.slug, randomUUID()]));

  await prisma.$transaction(
    async (tx) => {
      await tx.store.create({
        data: {
          id: storeId,
          name: "ورق",
          slug: SLUG,
          userId: owner.id,
          subscriptionStatus: "ACTIVE",
          subscriptionEndsAt: yearOut,
          autoRenew: false,
          planSelected: true,
          ...(plan && { planId: plan.id }),
          onboardingCompleted: true,
          businessCategory: "مكتبات وأدوات مكتبية",
          settings: {
            create: {
              themeId: "waraq",
              themeConfig: THEME_CONFIG,
              fontId: "ibm-plex-sans-arabic",
              navbarVariant: "default",
              storeLanguage: "ar",
              shippingPrice: 4000,
              description: "مكتبة وأدوات مكتبية: كشاكيل وأقلام وألوان وكتب. ده متجر تجريبي من كاشو لعرض ثيم «كاشو ورق»: المنتجات للعرض بس والطلبات منه مش هتتنفّذ.",
              announcementText: "متجر تجريبي لعرض ثيم كاشو ورق — الطلبات مش هتتنفّذ | توصيل مجاني فوق ٥٠٠ جنيه | تغليف هدايا ببلاش",
              seoTitle: "ورق — مكتبة وأدوات مكتبية (متجر تجريبي)",
              seoDescription: "متجر تجريبي من كاشو لعرض ثيم «كاشو ورق» للمكتبات ومحلات الأدوات المكتبية.",
              isIndexed: false,
              emailNewOrders: false,
              emailCustomerOrders: false,
              emailStoreAlerts: false,
            },
          },
        },
      });

      await tx.category.createMany({
        data: CATEGORIES.map((c, i) => ({ id: catIds[c.key], storeId, name: c.name, slug: c.key, image: c.image, createdAt: new Date(now - (90 - i) * DAY) })),
      });

      await tx.product.createMany({
        data: PRODUCTS.map((p, i) => {
          const images = p.images.map((id) => img(id));
          return {
            id: productIds[p.slug],
            storeId,
            categoryId: catIds[p.cat],
            name: p.name,
            slug: `${SLUG}-${p.slug}`,
            description: p.description,
            price: p.price,
            compareAtPrice: p.compareAt ?? null,
            image: images[0],
            images,
            brand: p.brand ?? null,
            stock: p.stock,
            sku: `WQ-${String(i + 1).padStart(3, "0")}`,
            sizes: p.sizes ?? [],
            colors: p.colors ?? [],
            weight: p.weight ?? null, // kg
            attributes: p.attributes ?? [],
            isActive: true,
            isFeatured: Boolean(p.featured),
            createdAt: new Date(now - p.age * DAY),
          };
        }),
      });

      await tx.banner.createMany({
        data: BANNERS.map((b, i) => ({
          storeId,
          title: b.title,
          subtitle: b.subtitle,
          ctaLabel: b.cta,
          image: wide(b.photo),
          mobileImage: tall(b.photo),
          position: i,
          linkType: b.link.type,
          linkCategoryId: b.link.cat ? catIds[b.link.cat] : null,
        })),
      });

      await tx.shippingMethod.createMany({
        data: [
          { storeId, name: "القاهرة والجيزة", price: 4000, estimatedDays: 2, sortOrder: 0 },
          { storeId, name: "باقي المحافظات", price: 6500, estimatedDays: 4, sortOrder: 1 },
        ],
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
          reviewDate: new Date(now - (2 + i * 2) * DAY),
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
