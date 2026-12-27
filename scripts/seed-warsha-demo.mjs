// Casho Warsha showcase store: an auto-parts shop with real parts — the
// brands, part numbers, fitments and prices are ones listed by Egyptian parts
// shops in December 2026 (rounded to the pound; the source of each price is on
// its row) — so the model finder, «يناسبك», the fit table, part-number search
// and the wall of brands all show with real data. Photos are from Unsplash and
// illustrate the kind of part, not the exact box. The model years are each
// model's production years. The store's name is made up for the demo.
//
//   node scripts/seed-warsha-demo.mjs              create it (refuses if the slug exists)
//   node scripts/seed-warsha-demo.mjs --showcase   also list it first under «أمثلة كاشو» on casho.store
//   node scripts/seed-warsha-demo.mjs --remove     delete the store, its owner account and its example card
//
// Its own owner account (never attached to a real user). The password is
// printed once. No orders are created, so platform stats stay untouched.

import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import argon2 from "argon2";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const SLUG = "warsha";
const OWNER_EMAIL = "warsha-demo@casho.store";
const DAY = 24 * 60 * 60 * 1000;

// A path (starts with "/") is a photo kept in public/: the filter's background is cleaned up.
const crop = (id, w, h, extra = "crop=entropy") => id.startsWith("/") ? id : `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&${extra}&q=80`;
const shot = (id) => crop(id, 1000, 1000);
const wide = (id) => crop(id, 2000, 1100);
const tall = (id) => crop(id, 900, 1200);
const a = (pairs) => pairs.map(([key, value]) => ({ key, value }));

// Unsplash photo ids (checked by eye: no other brand's name on a part).
const PH = {
  disc: "1613214150384-14921ff659b2",
  discBlue: "1656232976683-7b688560e427",
  discSlotted: "1760317890322-364a810cd4da",
  caliper: "1760317890314-e964ffd7e6a6",
  plug: "1782885044249-863562f7e93e",
  plugs: "1782885044133-27c4df887d96",
  filterElement: "/themes/demo/warsha-filter.webp",
  filterSpinOn: "1795575634416-24372ac6d40f",
  filterFitting: "1795575634736-2e9e638102d7",
  airFilter: "1522598140461-ec9911e01c53",
  can: "1663177207329-15541ee7951d",
  bottles: "1766933181278-16bf0bb27e13",
  battery: "1693718641851-fd3ac0b7af4e",
  jumpers: "1597766325363-f5576d851d6a",
  alternator: "1779263569890-ce0389630b10",
  belts: "1486262715619-67b85e0b08d3",
  shocks: "1760836395716-7dd00b71311a",
  arm: "1795538139276-f6ffba55ae8d",
  headlight: "1763313299304-606adcbcc965",
  halogen: "1779263427888-cec215a668de",
  headlightBlue: "1542282088-fe8426682b8f",
  mechanic: "1615906655593-ad0386982a0f",
  wheelGun: "1593699199342-59b40e08f0ac",
};

// ─── Catalog ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { key: "brakes", name: "فرامل", image: PH.disc },
  { key: "filters", name: "فلاتر", image: PH.filterElement },
  { key: "oils", name: "زيوت", image: PH.can },
  { key: "electrical", name: "بطارية وكهربا", image: PH.battery },
  { key: "ignition", name: "بوجيهات", image: PH.plugs },
  { key: "lights", name: "لمبات وإضاءة", image: PH.headlightBlue },
  { key: "suspension", name: "عفشة ومساعدين", image: PH.shocks },
  { key: "engine", name: "سيور ومحرك", image: PH.belts },
];

const NAE = "nautoexpress.com";

// price / compareAt in EGP (whole pounds), weight in kg, age in days.
const PRODUCTS = [
  // Brakes
  { slug: "hiq-sp1399", cat: "brakes", featured: true, age: 6, name: "تيل فرامل أمامي هاي كيو أكسنت RB والنترا", price: 855, stock: 24, weight: 1.6, brand: "Hi-Q", sku: "SP1399", source: NAE,
    images: [PH.discBlue, PH.disc], attributes: a([["المكان", "أمامي"], ["المحتوى", "طقم ٤ قطع"], ["يناسب", "هيونداي أكسنت RB 2011-2018، هيونداي النترا MD 2011-2016، كيا ريو 2012-2017، كيا سيراتو 2013-2018"]]),
    description: "طقم تيل أمامي للعجلتين. لو الفرامل بتصفّر أو الدواسة بتنزل أكتر من العادي، غالبًا ده وقته.\n\nيُفضّل تغيير الطقم كامل للعجلتين مع بعض، والكشف على الطنابير وقت التركيب." },
  { slug: "ate-13046028202", cat: "brakes", featured: true, age: 20, name: "تيل فرامل خلفي ATE أوكتافيا وجولف", price: 1710, stock: 11, weight: 1.3, brand: "ATE", sku: "13.0460-2820.2", source: NAE,
    images: [PH.caliper, PH.discSlotted], attributes: a([["المكان", "خلفي"], ["المحتوى", "طقم ٤ قطع"], ["يناسب", "سكودا أوكتافيا A5 2004-2013، سكودا أوكتافيا A7 2013-2020، فولكس فاجن جولف 2004-2020، سيات ليون 2005-2020"]]),
    description: "تيل خلفي من ATE لعربيات مجموعة فولكس فاجن. قارن الرقم اللي على التيل القديم قبل ما تطلب." },
  { slug: "jetour-f013501080", cat: "brakes", age: 3, name: "تيل فرامل أمامي أصلي جيتور X70", price: 3158, compareAt: 6270, stock: 5, weight: 1.8, brand: "Jetour", sku: "F013501080", source: NAE,
    images: [PH.discSlotted], attributes: a([["المكان", "أمامي"], ["النوع", "أصلي وكالة"], ["يناسب", "جيتور X70 2018+، سوايست DX8 2022+"]]),
    description: "التيل الأمامي الأصلي لجيتور X70 وسوايست DX8." },
  { slug: "hiq-sp1360", cat: "brakes", age: 41, name: "تيل فرامل أمامي هاي كيو لانسر شارك", price: 927, stock: 16, weight: 1.5, brand: "Hi-Q", sku: "SP1360", source: NAE,
    images: [PH.disc], attributes: a([["المكان", "أمامي"], ["المحتوى", "طقم ٤ قطع"], ["يناسب", "ميتسوبيشي لانسر شارك 2008-2017"]]),
    description: "طقم تيل أمامي للانسر شارك." },
  // Filters
  { slug: "vw-06a115561b", cat: "filters", featured: true, age: 9, name: "فلتر زيت أصلي سكودا وفولكس فاجن", price: 599, stock: 38, weight: 0.4, brand: "VW Group", sku: "06A115561B", source: NAE,
    images: [PH.filterSpinOn, PH.filterFitting], attributes: a([["النوع", "أصلي وكالة"], ["التغيير", "مع كل غيار زيت"], ["يناسب", "سكودا أوكتافيا A5 2004-2013، فولكس فاجن جولف 2004-2012، سيات ليون 2005-2012"]]),
    description: "فلتر زيت أصلي بيتغيّر مع كل غيار زيت. ادهن الجوان بنقطة زيت نضيف واربطه بالإيد." },
  { slug: "jpn-ox3392d", cat: "filters", age: 30, name: "فلتر زيت JPN بيجو وستروين", price: 154, stock: 52, weight: 0.2, brand: "JPN", sku: "OX339/2D", source: NAE,
    images: [PH.filterElement], attributes: a([["النوع", "خرطوشة ورق"], ["التغيير", "مع كل غيار زيت"], ["يناسب", "بيجو 301 2012-2020، بيجو 308 2008-2013، ستروين C4 2005-2018، ستروين C-Elysee 2012-2020"]]),
    description: "فلتر خرطوشة بيتركّب جوه جسم الفلتر الأصلي." },
  { slug: "bosch-1457433529", cat: "filters", age: 14, name: "فلتر هوا بوش لوجان وداستر", price: 285, stock: 29, weight: 0.3, brand: "Bosch", sku: "1457433529", source: NAE,
    images: [PH.airFilter], attributes: a([["النوع", "فلتر هوا محرك"], ["يناسب", "رينو لوجان 2008-2020، رينو سانديرو 2010-2020، رينو داستر 2012-2020"]]),
    description: "فلتر هوا للمحرك. الفلتر المسدود بيزوّد استهلاك البنزين ويقلل العزم." },
  // Oils
  { slug: "shell-ultra-5w40-5l", cat: "oils", featured: true, age: 4, name: "زيت شل هيلكس ألترا 5W-40 — ٥ لتر", price: 3439, stock: 33, weight: 4.6, brand: "Shell", sku: "HX-ULTRA-5W40-5L", source: NAE,
    images: [PH.can], attributes: a([["اللزوجة", "5W-40"], ["العبوة", "5 لتر"], ["التغيير", "كل 10,000 كم"]]),
    description: "زيت محرك تخليقي بالكامل. اتأكد من اللزوجة المكتوبة في كتاب العربية قبل ما تختار." },
  { slug: "shell-ultra-0w20-5l", cat: "oils", age: 18, name: "زيت شل هيلكس ألترا 0W-20 — ٥ لتر", price: 3776, compareAt: 3974, stock: 9, weight: 4.6, brand: "Shell", sku: "HX-ULTRA-0W20-5L", source: NAE,
    images: [PH.bottles], attributes: a([["اللزوجة", "0W-20"], ["العبوة", "5 لتر"], ["التغيير", "كل 10,000 كم"]]),
    description: "زيت تخليقي خفيف للمحركات الحديثة اللي كتابها بيطلب 0W-20." },
  // Battery & electrical
  { slug: "varta-td70-62", cat: "electrical", featured: true, age: 2, name: "بطارية فارتا بلو ٦٢ أمبير", price: 4000, stock: 8, weight: 15, brand: "VARTA", sku: "TD70", source: NAE,
    images: [PH.battery], attributes: a([["السعة", "62 أمبير"], ["الجهد", "12 فولت"], ["القطب الموجب", "شمال"]]),
    description: "بطارية ناشفة ١٢ فولت. قبل ما تطلب قيس مكان البطارية وشوف القطب الموجب ناحية إيه." },
  { slug: "energizer-jumper-cables", cat: "electrical", age: 11, name: "كابل اشتراك بطارية إنرجايزر", price: 1520, compareAt: 3040, stock: 4, weight: 1.9, brand: "Energizer", sku: "ENB-16FT-4GA", source: "jumia.com.eg",
    images: [PH.jumpers], attributes: a([["الطول", "16 قدم (4.9 متر)"], ["التخانة", "4 جيدج"], ["يناسب", "كل السيارات"]]),
    description: "كابل اشتراك تقيل بشنطة. وصّل الأحمر بالموجب الأول، وآخر كلبس أسود على حتة حديد بعيد عن البطارية." },
  { slug: "vw-06f903023f", cat: "electrical", age: 52, name: "دينامو أصلي جولف وباسات وسوبيرب", price: 5700, stock: 2, weight: 6.8, brand: "VW Group", sku: "06F903023F", source: NAE,
    images: [PH.alternator], attributes: a([["النوع", "أصلي وكالة"], ["البكرة", "Freewheel"], ["يناسب", "فولكس فاجن جولف 2004-2012، فولكس فاجن باسات 2005-2010، سكودا سوبيرب 2008-2015"]]),
    description: "دينامو أصلي ببكرة حرة. لو لمبة البطارية منوّرة والبطارية سليمة، افحص الدينامو." },
  // Ignition
  { slug: "peugeot-5960g4", cat: "ignition", age: 25, name: "بوجيه أصلي بيجو 208 و308 و3008", price: 781, stock: 40, weight: 0.08, brand: "Peugeot", sku: "5960G4", source: NAE,
    images: [PH.plug], attributes: a([["العدد", "بوجيه واحد"], ["النوع", "أصلي وكالة"], ["يناسب", "بيجو 208 2012-2019، بيجو 308 2008-2021، بيجو 3008 2009-2016، ستروين C4 2010-2018"]]),
    description: "السعر للبوجيه الواحد. الموتور ٤ سلندر محتاج أربعة، وبيتغيّروا مع بعض." },
  { slug: "bosch-0242135563", cat: "ignition", featured: true, age: 7, name: "طقم بوجيهات بوش دبل إيريديوم تيبو", price: 720, stock: 21, weight: 0.3, brand: "Bosch", sku: "0242135563", source: "zabtha.com",
    images: [PH.plugs, PH.plug], attributes: a([["العدد", "طقم"], ["النوع", "دبل إيريديوم"], ["يناسب", "فيات تيبو 2016+"]]),
    description: "طقم بوجيهات إيريديوم من بوش لفيات تيبو." },
  // Lights
  { slug: "led-h7", cat: "lights", featured: true, age: 1, name: "طقم لمبات كشاف LED مقاس H7", price: 2280, stock: 13, weight: 0.4, sku: "LEDH7", source: NAE,
    images: [PH.headlight, PH.headlightBlue], attributes: a([["القاعدة", "H7"], ["العدد", "لمبتين"]]),
    description: "لمبتين LED بقاعدة H7. شوف المقاس المكتوب على لمبتك القديمة قبل ما تطلب." },
  { slug: "osram-h4", cat: "lights", age: 60, name: "لمبة كشاف هالوجين أوسرام H4", price: 109, stock: 90, weight: 0.05, brand: "OSRAM", sku: "OSRH4", source: NAE,
    images: [PH.halogen], attributes: a([["القاعدة", "H4"], ["الجهد", "12 فولت"]]),
    description: "لمبة هالوجين عالي وواطي في لمبة واحدة. ما تمسكش الزجاج بإيدك وانت بتركّبها." },
  // Suspension
  { slug: "corolla-shock", cat: "suspension", age: 33, name: "مساعد تويوتا كورولا أصلي", price: 4000, stock: 6, weight: 4.5, brand: "Toyota", source: "autozone-mag.com",
    images: [PH.shocks], attributes: a([["العدد", "مساعد واحد"], ["النوع", "أصلي وكالة"], ["يناسب", "تويوتا كورولا 2020-2023"]]),
    description: "السعر للمساعد الواحد. بيتغيّروا اتنين اتنين (الأماميين مع بعض أو الخلفيين مع بعض)." },
  { slug: "vw-1k0199231j", cat: "suspension", age: 70, name: "كرسي مقص شمال أصلي أوكتافيا A5 وجولف", price: 3956, stock: 3, weight: 2.7, brand: "VW Group", sku: "1K0199231J", source: NAE,
    images: [PH.arm], attributes: a([["المكان", "أمامي شمال"], ["النوع", "أصلي وكالة"], ["يناسب", "سكودا أوكتافيا A5 2004-2013، فولكس فاجن جولف 2004-2012"]]),
    description: "كرسي المقص الأمامي الشمال بالجلبة. بعد تركيبه لازم ظبط زوايا." },
  // Belts & engine
  { slug: "corolla-belt-kit", cat: "engine", age: 45, name: "طقم سيور تويوتا كورولا الجمل", price: 700, stock: 14, weight: 0.6, brand: "Toyota", source: "autospare.com.eg",
    images: [PH.belts], attributes: a([["المحتوى", "طقم سيور"], ["يناسب", "تويوتا كورولا 2000-2007"]]),
    description: "طقم السيور لكورولا الجمل. لو بتسمع صفارة أول ما العربية تدور، بص على السيور." },
];

// The first banner leads the slideshow.
const BANNERS = [
  { title: "فراملك أول حاجة تطمّن عليها", subtitle: "تيل أمامي وخلفي من Hi-Q وATE وأصلي وكالة، من ٨٥٥ جنيه.", cta: "شوف الفرامل", photo: PH.discBlue, link: "brakes" },
  { title: "غيار الزيت كامل من مكان واحد", subtitle: "الزيت والفلتر، ورقم القطعة قدامك قبل ما تطلب.", cta: "شوف الزيوت", photo: PH.filterFitting, link: "oils" },
  { title: "نوّر طريقك", subtitle: "لمبات LED وهالوجين بمقاس لمبتك.", cta: "شوف اللمبات", photo: PH.headlightBlue, link: "lights" },
];

const THEME_CONFIG = {
  presetId: "warsha",
  sectionContent: {
    urgency: { headline: "أسعار نزلت", showStockBadge: true },
    whyChooseUs: {
      headline: "قبل ما تطلب",
      cards: [
        { icon: "🔎", title: "قارن رقم القطعة", description: "الرقم مكتوب على كل منتج، انسخه وقارنه باللي معاك." },
        { icon: "🚗", title: "اختار عربيتك مرة", description: "وهنكتبلك «يناسبك» على كل قطعة بتركب عليها." },
        { icon: "💬", title: "ابعتلنا صورة", description: "مش متأكد؟ صوّر القطعة القديمة وابعتها." },
        { icon: "↩️", title: "استبدال خلال ١٤ يوم", description: "طول ما القطعة ما اتركّبتش وفي علبتها." },
      ],
    },
  },
  // No invented reviews on a demo: the testimonials section stays off.
  sectionOverrides: { home: { showTestimonials: false } },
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
        name: "ورشة — متجر تجريبي",
        password: hash,
        passwordAlgo: "argon2id",
        businessType: "قطع غيار سيارات",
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
          name: "ورشة",
          slug: SLUG,
          userId: owner.id,
          subscriptionStatus: "ACTIVE",
          subscriptionEndsAt: yearOut,
          autoRenew: false,
          planSelected: true,
          ...(plan && { planId: plan.id }),
          onboardingCompleted: true,
          businessCategory: "قطع غيار سيارات",
          settings: {
            create: {
              themeId: "warsha",
              themeConfig: THEME_CONFIG,
              fontId: "cairo",
              navbarVariant: "compact",
              storeLanguage: "ar",
              shippingPrice: 5000,
              description: "قطع غيار وزيوت وبطاريات لأشهر العربيات في مصر. ده متجر تجريبي من كاشو لعرض ثيم «كاشو ورشة»: الأسعار من محلات مصرية في ديسمبر ٢٠٢٦، والصور توضيحية، والطلبات منه مش هتتنفّذ.",
              announcementText: "متجر تجريبي لعرض ثيم كاشو ورشة، والطلبات مش هتتنفّذ | الأسعار من السوق المصري، ديسمبر ٢٠٢٦ | الصور توضيحية",
              seoTitle: "ورشة — قطع غيار سيارات (متجر تجريبي)",
              seoDescription: "متجر تجريبي من كاشو لعرض ثيم «كاشو ورشة» لقطع الغيار.",
              isIndexed: false,
              emailNewOrders: false,
              emailCustomerOrders: false,
              emailStoreAlerts: false,
            },
          },
        },
      });

      await tx.category.createMany({
        data: CATEGORIES.map((c, i) => ({ id: catIds[c.key], storeId, name: c.name, slug: c.key, image: crop(c.image, 800, 560), createdAt: new Date(now - (90 - i) * DAY) })),
      });

      await tx.product.createMany({
        data: PRODUCTS.map((p) => {
          const images = p.images.map((id) => shot(id));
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
            sku: p.sku ?? null,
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
          linkType: "CATEGORY",
          linkCategoryId: catIds[b.link],
        })),
      });

      await tx.shippingMethod.createMany({
        data: [
          { storeId, name: "القاهرة والجيزة", price: 5000, estimatedDays: 2, sortOrder: 0 },
          { storeId, name: "باقي المحافظات", price: 7500, estimatedDays: 5, sortOrder: 1 },
        ],
      });

      if (process.argv.includes("--showcase")) {
        const first = await tx.showcaseSite.aggregate({ _min: { sortOrder: true } });
        await tx.showcaseSite.create({
          data: {
            // The section speaks of real merchants, so the card says what this is.
            name: "ورشة (متجر تجريبي)",
            category: "automotive",
            url: `https://${SLUG}.${process.env.ROOT_DOMAIN || "casho.store"}`,
            imageUrl: "/themes/warsha-desktop.webp",
            storeId,
            sortOrder: (first._min.sortOrder ?? 0) - 1,
          },
        });
      }
    },
    { timeout: 60_000 },
  );

  console.log(`Created "${SLUG}": ${CATEGORIES.length} categories, ${PRODUCTS.length} products, ${BANNERS.length} banners.`);
  console.log(`Owner login: ${OWNER_EMAIL} / ${password}`);
}

try {
  await (process.argv.includes("--remove") ? remove() : create());
} finally {
  await prisma.$disconnect();
  await pool.end();
}
