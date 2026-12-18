// Casho Beit showcase store: a furniture showroom with a real-looking catalog
// (photos from Unsplash), rooms as categories, room banners, measurements in
// each product's «خصائص مخصصة», reviews and section copy, rendered with the
// `beit` theme at beit.<root domain>.
//
//   node scripts/seed-beit-demo.mjs            create it (refuses if the slug exists)
//   node scripts/seed-beit-demo.mjs --remove   delete the store and its owner account
//
// Its own owner account (never attached to a real user). The password is
// printed once. No orders are created, so platform stats stay untouched.

import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import argon2 from "argon2";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const SLUG = "beit";
const OWNER_EMAIL = "beit-demo@casho.store";
const DAY = 24 * 60 * 60 * 1000;

const img = (id, w = 1000) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80`;
const wide = (id) => `https://images.unsplash.com/photo-${id}?w=2200&h=1250&fit=crop&crop=entropy&q=80`;
const tall = (id) => `https://images.unsplash.com/photo-${id}?w=900&h=1300&fit=crop&crop=entropy&q=80`;
const a = (pairs) => pairs.map(([key, value]) => ({ key, value }));

// ─── Catalog ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { key: "living", name: "الليفينج", image: img("1616486338812-3dadae4b4ace", 1400) },
  { key: "bedroom", name: "أوض النوم", image: img("1505693416388-ac5ce068fe85", 900) },
  { key: "dining", name: "السفرة", image: img("1617806118233-18e1de247200", 900) },
  { key: "reception", name: "الريسبشن", image: img("1618220179428-22790b461013", 900) },
  { key: "office", name: "المكاتب", image: img("1524758631624-e2822e304c36", 900) },
];

// price / compareAt in EGP (whole pounds), weight in kg, age in days.
const PRODUCTS = [
  { slug: "nile-sofa", cat: "living", featured: true, age: 4, name: "كنبة «نيل» ٣ مقاعد", price: 18750, compareAt: 21500, stock: 6, weight: 62, brand: "بيت الخشب",
    images: ["1555041469-a586c61ea9bc", "1540574163026-643ea20ade25"], colors: ["زيتي", "كراميل", "بيج"],
    attributes: a([["الأبعاد", "220×92×84 سم"], ["الخامة", "قطيفة على هيكل زان"], ["الضمان", "5 سنين على الهيكل"], ["التركيب", "مجاني في القاهرة والجيزة"]]),
    description: "كنبة ٣ مقاعد بقطيفة تقيلة ورجل زان طبيعي.\nالمراتب إسفنج كثافة ٣٢ ملفوف داكرون، والهيكل زان مجفف ومعالج ضد السوس." },
  { slug: "laurent-leather-sofa", cat: "living", featured: true, age: 12, name: "كنبة «لوران» جلد طبيعي", price: 34900, stock: 3, weight: 75, brand: "بيت الخشب",
    images: ["1540574163026-643ea20ade25", "1600210492486-724fe5c67fb0"],
    attributes: a([["العرض", "210"], ["العمق", "95"], ["الارتفاع", "82"], ["الخامة", "جلد طبيعي كونياك"], ["الضمان", "5 سنين"]]),
    description: "جلد طبيعي بيكتسب لون أعمق مع الوقت، ومخدات ريش." },
  { slug: "luna-armchair", cat: "reception", featured: true, age: 8, name: "فوتيه «لونا» كابتونيه", price: 6400, stock: 9, weight: 18,
    images: ["1567538096630-e0c55bd6374c", "1598300042247-d088f8ab3a91"],
    attributes: a([["العرض", "76"], ["العمق", "70"], ["الارتفاع", "88"], ["الخامة", "بوكليه + زان"], ["الضمان", "سنتين"]]),
    description: "فوتيه كابتونيه بخياطة يدوي، مناسب للريسبشن وركن القراية." },
  { slug: "mersa-armchair", cat: "reception", age: 30, name: "فوتيه «مِرسى» مستردة", price: 8900, compareAt: 9900, stock: 4, weight: 20,
    images: ["1586023492125-27b2c045efd7"],
    attributes: a([["الأبعاد", "72×78×90"], ["الخامة", "كتان مستردة"]]),
    description: "فوتيه مستردة بظهر عالي ودراعات مدورة." },
  { slug: "october-coffee-table", cat: "living", age: 20, name: "ترابيزة «أكتوبر» دايرية", price: 4200, stock: 12, weight: 14,
    images: ["1533090481720-856c6e3c1fdc"],
    attributes: a([["العرض", "90"], ["الارتفاع", "45"], ["الخامة", "خشب أرو"]]),
    description: "ترابيزة وسط دايرية من خشب الأرو." },
  { slug: "nour-bed", cat: "bedroom", featured: true, age: 6, name: "سرير «نور» كابتونيه ١٦٠", price: 22500, stock: 5, weight: 80,
    images: ["1505693416388-ac5ce068fe85"],
    attributes: a([["الأبعاد", "176×212×130 سم"], ["الخامة", "قطيفة + زان"], ["الضمان", "5 سنين"]]),
    description: "سرير ١٦٠×٢٠٠ بضهر كابتونيه عالي، المرتبة مش معاه." },
  { slug: "side-table", cat: "bedroom", age: 50, name: "كومودينو «صبح»", price: 1850, stock: 20, weight: 6,
    images: ["1499933374294-4584851497cc"],
    attributes: a([["العرض", "40"], ["الارتفاع", "55"], ["الخامة", "MDF مدهون"]]),
    description: "كومودينو صغير برجل خشب." },
  { slug: "emerald-dining", cat: "dining", featured: true, age: 10, name: "سفرة «زمرد» ٦ كراسي", price: 41500, compareAt: 47000, stock: 2, weight: 140,
    images: ["1617806118233-18e1de247200", "1602872030219-ad2b9a54315c"],
    attributes: a([["الأبعاد", "180×90×76"], ["الخامة", "رخام صناعي + قطيفة زيتي"], ["الضمان", "3 سنين"]]),
    description: "ترابيزة ١٨٠ سم و٦ كراسي قطيفة زيتي برجل دهبي." },
  { slug: "nordic-chair", cat: "dining", age: 40, name: "كرسي «نورديك»", price: 1450, stock: 30, weight: 5,
    images: ["1519947486511-46149fa0a254"], colors: ["أبيض", "أسود"],
    attributes: a([["الأبعاد", "46×52×82"], ["الخامة", "بولي بروبلين + زان"]]),
    description: "كرسي سفرة خفيف ومريح." },
  { slug: "bar-stool", cat: "dining", age: 70, name: "كرسي بار «كاونتر»", price: 1650, stock: 16, weight: 6,
    images: ["1581539250439-c96689b516dd"],
    attributes: a([["الارتفاع", "75"], ["الخامة", "فايبر + زان"]]),
    description: "كرسي بار بمسند رجل معدن." },
  { slug: "oak-console", cat: "reception", age: 25, name: "كونسول «عطر» بالمراية", price: 12500, stock: 4, weight: 30,
    images: ["1618220179428-22790b461013"],
    attributes: a([["الأبعاد", "140×40×80"], ["الخامة", "خشب أرو + رتان"], ["الضمان", "سنتين"]]),
    description: "كونسول رتان بدُرج ومراية دايرية." },
  { slug: "arc-lamp", cat: "office", age: 15, name: "أباجورة «قوس» أرضي", price: 2300, stock: 11, weight: 7,
    images: ["1507473885765-e6ed057f782c"],
    attributes: a([["الارتفاع", "160"], ["الخامة", "معدن مدهون"]]),
    description: "أباجورة أرضي بدماغ بتتحرك." },
  { slug: "office-set", cat: "office", age: 35, name: "ركنة مكتب «فوكس»", price: 15800, stock: 3, weight: 55,
    images: ["1524758631624-e2822e304c36"],
    attributes: a([["الخامة", "قماش مقاوم للبقع"], ["الضمان", "سنتين"]]),
    description: "ركنة استقبال للمكاتب والشركات." },
];

const BANNERS = [
  { title: "بيتك يستاهل قطعة تعيش معاه", subtitle: "أثاث متصنّع في دمياط من خشب زان وجلد طبيعي، يوصلك متركّب.", cta: "تسوّق الأوضة دي", photo: "1600210492486-724fe5c67fb0", link: { type: "CATEGORY", cat: "living" } },
  { title: "أوضة نوم تهدّي", subtitle: "سراير كابتونيه وكومودينو بخشب طبيعي.", cta: "شوف أوض النوم", photo: "1505693416388-ac5ce068fe85", link: { type: "CATEGORY", cat: "bedroom" } },
  { title: "سفرة تجمع العيلة", subtitle: "مجموعات ٦ و٨ كراسي بخصم لحد ١٥٪.", cta: "شوف السفرة", photo: "1617806118233-18e1de247200", link: { type: "CATEGORY", cat: "dining" } },
];

const REVIEWS = [
  ["nile-sofa", "منى عادل", 5, "أحلى من الصور", "القطيفة تقيلة والزيتي لونه شيك جدًا، ووصلت متركّبة في ٥ أيام."],
  ["nile-sofa", "كريم فؤاد", 5, null, "المقاسات مظبوطة زي المكتوب بالظبط، دخلت الأوضة من غير مشاكل."],
  ["nour-bed", "سلمى رضا", 4, null, "السرير متين جدًا، بس التوصيل اتأخر يومين."],
  ["emerald-dining", "أحمد صبري", 5, "تستاهل", "الكراسي مريحة والترابيزة تقيلة ومحترمة."],
];

const THEME_CONFIG = {
  presetId: "beit",
  sectionOverrides: { home: { showOfferStrip: true, showTestimonials: true } },
  sectionContent: {
    offerStrip: { items: ["توصيل وتركيب مجاني في القاهرة والجيزة", "ضمان ٥ سنين على الهيكل", "تقسيط لحد ١٢ شهر", "عينات القماش ببلاش"] },
    whyChooseUs: {
      headline: "ليه بيت الخشب؟",
      cards: [
        { icon: "🪵", title: "خشب زان طبيعي", description: "هياكل زان مجفف ومعالج، مش MDF." },
        { icon: "🚚", title: "توصيل وتركيب", description: "فريقنا بيوصل ويركّب ويشيل الكراتين." },
        { icon: "🛡️", title: "ضمان ٥ سنين", description: "على الهيكل والسوست." },
        { icon: "💳", title: "تقسيط", description: "لحد ١٢ شهر من غير مقدم." },
      ],
    },
    testimonials: {
      headline: "قالوا عن بيت الخشب",
      items: [
        { name: "منى عادل", text: "الكنبة وصلت متركّبة والفريق كان محترم جدًا.", rating: 5 },
        { name: "أحمد صبري", text: "السفرة أحلى من الصور بكتير.", rating: 5 },
        { name: "سلمى رضا", text: "المقاسات اللي على الموقع مظبوطة، ساعدتني أختار.", rating: 5 },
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
        name: "بيت — متجر تجريبي",
        password: hash,
        passwordAlgo: "argon2id",
        businessType: "منزل وديكور",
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
          name: "بيت الخشب",
          slug: SLUG,
          userId: owner.id,
          subscriptionStatus: "ACTIVE",
          subscriptionEndsAt: yearOut,
          autoRenew: false,
          planSelected: true,
          ...(plan && { planId: plan.id }),
          onboardingCompleted: true,
          businessCategory: "منزل وديكور",
          settings: {
            create: {
              themeId: "beit",
              themeConfig: THEME_CONFIG,
              fontId: "ibm-plex-sans-arabic",
              navbarVariant: "default",
              storeLanguage: "ar",
              shippingPrice: 6000,
              description: "أثاث متصنّع في دمياط من خشب زان وجلد طبيعي. ده متجر تجريبي من كاشو لعرض ثيم «كاشو بيت»: المنتجات للعرض بس والطلبات منه مش هتتنفّذ.",
              announcementText: "متجر تجريبي لعرض ثيم كاشو بيت — الطلبات مش هتتنفّذ | توصيل وتركيب مجاني في القاهرة | ضمان ٥ سنين على الهيكل",
              seoTitle: "بيت الخشب — أثاث (متجر تجريبي)",
              seoDescription: "متجر تجريبي من كاشو لعرض ثيم «كاشو بيت» لمحلات الأثاث.",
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
            sku: `BT-${String(i + 1).padStart(3, "0")}`,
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
          { storeId, name: "القاهرة والجيزة — توصيل وتركيب", price: 0, estimatedDays: 5, sortOrder: 0 },
          { storeId, name: "باقي المحافظات", price: 45000, estimatedDays: 9, sortOrder: 1 },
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
