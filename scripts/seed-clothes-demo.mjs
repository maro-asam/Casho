// Casho Clothes showcase store: a clothing store with a real-looking catalog
// (photos from Unsplash, no visible brand logos) — t-shirts, shirts, jeans,
// jackets, dresses, shoes and bags with real sizes and colors, so the sizes
// on the card, the size guide, «اعرف مقاسك», «اشتري اللوك», the category
// tabs, «فاضل N بس» and the delivery dates all show — banners, reviews and
// section copy, rendered with the `clothes` theme at clothes.<root domain>.
// The store name and the brand on the pieces are made up for the demo.
//
//   node scripts/seed-clothes-demo.mjs            create it (refuses if the slug exists)
//   node scripts/seed-clothes-demo.mjs --remove   delete the store and its owner account
//
// Its own owner account (never attached to a real user). The password is
// printed once. No orders are created, so platform stats stay untouched.

import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import argon2 from "argon2";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const SLUG = "clothes";
const OWNER_EMAIL = "clothes-demo@casho.store";
const DAY = 24 * 60 * 60 * 1000;

const img = (id, w = 1000) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80`;
// Product photos cut to the theme's portrait plate, so every card lines up.
const shot = (id) => `https://images.unsplash.com/photo-${id}?w=900&h=1200&fit=crop&crop=entropy&q=80`;
const wide = (id) => `https://images.unsplash.com/photo-${id}?w=1800&h=1100&fit=crop&crop=faces,entropy&q=80`;
const tall = (id) => `https://images.unsplash.com/photo-${id}?w=900&h=1300&fit=crop&crop=faces,entropy&q=80`;
const a = (pairs) => pairs.map(([key, value]) => ({ key, value }));

// Unsplash photo ids (checked by eye: no visible brand logos or slogans).
const PH = {
  shopper: "1483985988355-763728e1935b",
  rack: "1490481651871-ab68de25d43d",
  skullTee: "1503342217505-b0a15ec3261c",
  whiteTee: "1521572163474-6864f9cf17ab",
  blackTee: "1583743814966-8936f5b7be1a",
  jeansWalk: "1541099649105-f69ad21f3246",
  leather: "1551028719-00167b16eac5",
  bomber: "1591047139829-d91aecb6caea",
  hoodie: "1556821840-3a63f95609a7",
  sweatWhite: "1620799140408-edc6dcb6d633",
  redDress: "1595777457583-95e059d581b8",
  floralRed: "1572804013309-59a88b7e92f1",
  canvasShoe: "1525966222134-fcfa99b8ae77",
  backpack: "1553062407-98eeb64c6a62",
  handbag: "1584917865442-de89df76afd3",
  greyTee: "1622445275463-afa2ab738c34",
  dotShirt: "1596755094514-f87e34085b2c",
  chinos: "1624378439575-d8705ad7ae80",
  joggers: "1594633312681-425c7b97ccd1",
  tee705: "1618354691373-d851c5c3a990",
  crochet: "1434389677669-e08b4cac3105",
  cap: "1588850561407-ed78c282e89b",
  floral: "1496747611176-843222e1e57c",
  coatCity: "1539109136881-3be0616acf4b",
  camelLook: "1552374196-1ab2a1c593e8",
  leatherMan: "1520975954732-35dd22299614",
  utility: "1544022613-e87ca75a784a",
  sweatOrange: "1578587018452-892bacefd3f2",
  teeStack: "1562157873-818bc0726f68",
  oxford: "1598033129183-c4f50c736f10",
  blackTeeMan: "1618517351616-38fb9c5210c6",
  whiteTeeHanger: "1581655353564-df123a1eb820",
  jeansStack: "1604176354204-9268737828e4",
  necklace: "1590548784585-643d2b9f2925",
  chunky: "1560769629-975ec94e6a86",
  skyShirt: "1620012253295-c15cc3e65df4",
  shorts: "1591195853828-11db59a44f6b",
};

const TOPS = ["S", "M", "L", "XL", "XXL"];
const DRESS = ["S", "M", "L", "XL"];
const WAIST = ["30", "32", "34", "36", "38"];
const SHOES = ["40", "41", "42", "43", "44"];
const COTTON = [["الخامة", "قطن ١٠٠٪"], ["العناية", "غسيل ٣٠ درجة، كي على حرارة متوسطة"]];

// ─── Catalog ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { key: "tshirts", name: "تيشيرتات", image: img(PH.whiteTee, 700) },
  { key: "jackets", name: "جواكت وهوديز", image: img(PH.leather, 700) },
  { key: "jeans", name: "جينز وبناطيل", image: img(PH.jeansStack, 700) },
  { key: "dresses", name: "فساتين وبلوزات", image: img(PH.redDress, 700) },
  { key: "shirts", name: "قمصان", image: img(PH.dotShirt, 700) },
  { key: "shoes", name: "شوزات", image: img(PH.chunky, 700) },
  { key: "bags", name: "شنط وإكسسوار", image: img(PH.handbag, 700) },
];

// price / compareAt in EGP (whole pounds), weight in kg, age in days.
const PRODUCTS = [
  // T-shirts
  { slug: "basic-white-tee", cat: "tshirts", featured: true, age: 40, name: "تيشيرت قطن بيسك أبيض", price: 349, compareAt: 450, stock: 64, weight: 0.25, brand: "Line",
    images: [PH.whiteTee, PH.whiteTeeHanger], sizes: TOPS, colors: ["أبيض"], attributes: a([...COTTON, ["القصّة", "ريجولار"]]),
    description: "التيشيرت اللي بيتلبس مع كل حاجة: قطن ١٠٠٪ تقيل ٢٢٠ جرام، رقبة مستديرة ما بتوسعش مع الغسيل.\n\nالموديل طوله ١٨٣ سم ولابس مقاس L." },
  { slug: "oversized-black-tee", cat: "tshirts", featured: true, age: 5, name: "تيشيرت أوفر سايز أسود", price: 399, stock: 4, weight: 0.28, brand: "Line",
    images: [PH.blackTee, PH.blackTeeMan], sizes: TOPS, colors: ["أسود"], attributes: a([...COTTON, ["القصّة", "أوفر سايز"]]),
    description: "قصّة واسعة وكتف نازل، بطباعة صغيرة على الصدر. لو بتحبه مظبوط اطلب مقاس أصغر." },
  { slug: "graphic-tee", cat: "tshirts", age: 62, name: "تيشيرت جرافيك ٧٠٥", price: 379, compareAt: 420, stock: 2, weight: 0.26,
    images: [PH.tee705, PH.skullTee], sizes: ["M", "L", "XL"], colors: ["أسود"], attributes: a(COTTON),
    description: "تيشيرت أسود بطباعة دائرية على الصدر، طباعة سيلك سكرين ما بتتقشرش." },
  { slug: "everyday-tee", cat: "tshirts", age: 95, name: "تيشيرت يومي بألوان", price: 299, stock: 120, weight: 0.24,
    images: [PH.greyTee, PH.teeStack], sizes: TOPS, colors: ["رمادي", "أبيض", "كحلي", "نبيتي"], attributes: a(COTTON),
    description: "نفس القصّة المريحة في ٤ ألوان، قطن ناعم للبس كل يوم." },
  // Jackets & hoodies
  { slug: "leather-jacket", cat: "jackets", featured: true, age: 3, name: "جاكيت جلد بايكر", price: 2450, compareAt: 2990, stock: 7, weight: 1.4, brand: "Line",
    images: [PH.leather, PH.leatherMan], sizes: ["M", "L", "XL"], colors: ["أسود"], attributes: a([["الخامة", "جلد صناعي ناعم"], ["البطانة", "ساتان"], ["العناية", "تنضيف جاف"]]),
    description: "جاكيت بايكر بسوستة جانبية وأزرار معدن، بطانة ساتان من جوه." },
  { slug: "bomber-jacket", cat: "jackets", age: 48, name: "جاكيت بومبر خفيف", price: 1290, stock: 18, weight: 0.8,
    images: [PH.bomber], sizes: TOPS, colors: ["بني"], attributes: a([["الخامة", "نايلون مقاوم للهوا"], ["العناية", "غسيل يدوي"]]),
    description: "بومبر خفيف للخريف بأساور مطاط وجيوب جانبية." },
  { slug: "grey-hoodie", cat: "jackets", age: 1, name: "هودي رمادي بكابيشون", price: 899, stock: 3, weight: 0.6,
    images: [PH.hoodie], sizes: TOPS, colors: ["رمادي"], attributes: a([["الخامة", "قطن مبطّن فليس"], ["العناية", "غسيل ٣٠ درجة"]]),
    description: "هودي قطن مبطّن فليس من جوه، بجيب كانجارو وكابيشون برباط." },
  { slug: "crew-sweatshirt", cat: "jackets", age: 70, name: "سويت شيرت رقبة مستديرة", price: 749, compareAt: 890, stock: 33, weight: 0.55,
    images: [PH.sweatWhite, PH.sweatOrange], sizes: TOPS, colors: ["أبيض", "برتقالي"], attributes: a([["الخامة", "قطن وبوليستر"]]),
    description: "سويت شيرت بيسك في لونين، يتلبس لوحده أو تحت جاكيت." },
  { slug: "utility-jacket", cat: "jackets", age: 110, name: "جاكيت يوتيليتي كاكي", price: 1590, stock: 0, weight: 0.9,
    images: [PH.utility], sizes: ["S", "M", "L"], colors: ["زيتي"], attributes: a([["الخامة", "قطن كانفاس"]]),
    description: "جاكيت بأربع جيوب وقماش كانفاس تقيل." },
  // Jeans & trousers
  { slug: "slim-jeans", cat: "jeans", featured: true, age: 55, name: "جينز سليم فيت", price: 899, compareAt: 1100, stock: 41, weight: 0.7, brand: "Line",
    images: [PH.jeansWalk, PH.jeansStack], sizes: WAIST, colors: ["أزرق"], attributes: a([["الخامة", "دنيم ٩٨٪ قطن و٢٪ ليكرا"], ["القصّة", "سليم"], ["العناية", "اغسله مقلوب"]]),
    description: "جينز سليم بستريتش خفيف، مريح طول اليوم. المقاس بالوسط بالبوصة." },
  { slug: "chino-trousers", cat: "jeans", age: 88, name: "بنطلون تشينو كحلي", price: 749, stock: 26, weight: 0.6,
    images: [PH.chinos], sizes: WAIST, colors: ["كحلي"], attributes: a([["الخامة", "قطن تويل"], ["القصّة", "ستريت"]]),
    description: "تشينو بقصّة مستقيمة، ينفع للشغل وللخروج." },
  { slug: "denim-shorts", cat: "jeans", age: 120, name: "شورت جينز مقطّع", price: 449, compareAt: 550, stock: 15, weight: 0.35,
    images: [PH.shorts], sizes: ["S", "M", "L"], colors: ["سماوي"], attributes: a([["الخامة", "دنيم قطن"]]),
    description: "شورت جينز فاتح بتقطيع خفيف وطرف مقلوب." },
  { slug: "pink-joggers", cat: "jeans", age: 9, name: "بنطلون جوجر وردي", price: 549, stock: 22, weight: 0.4,
    images: [PH.joggers], sizes: ["S", "M", "L", "XL"], colors: ["وردي"], attributes: a([["الخامة", "قطن ناعم"]]),
    description: "جوجر واسع بأستك على الوسط والرجل، للبيت وللخروج." },
  // Dresses & tops
  { slug: "red-maxi-dress", cat: "dresses", featured: true, age: 6, name: "فستان ماكسي أحمر", price: 1450, compareAt: 1800, stock: 5, weight: 0.5,
    images: [PH.redDress], sizes: DRESS, colors: ["أحمر"], attributes: a([["الخامة", "شيفون مبطّن"], ["الطول", "ماكسي"], ["العناية", "غسيل يدوي"]]),
    description: "فستان ماكسي واسع بيتحرك معاكي، مبطّن ومناسب للسهرات والمناسبات." },
  { slug: "floral-dress", cat: "dresses", age: 44, name: "فستان صيفي مشجّر", price: 990, stock: 19, weight: 0.4,
    images: [PH.floral, PH.floralRed], sizes: DRESS, colors: ["مشجر"], attributes: a([["الخامة", "فيسكوز"]]),
    description: "فستان خفيف بورد صغير، ينفع للبحر وللخروجات." },
  { slug: "crochet-top", cat: "dresses", age: 76, name: "بلوزة كروشيه", price: 599, stock: 1, weight: 0.3,
    images: [PH.crochet], sizes: ["S", "M", "L"], colors: ["بيج"], attributes: a([["الخامة", "قطن كروشيه"]]),
    description: "بلوزة كروشيه بشراشيب، شغل يدوي." },
  // Shirts
  { slug: "dotted-denim-shirt", cat: "shirts", age: 12, name: "قميص دنيم منقّط", price: 799, stock: 24, weight: 0.4,
    images: [PH.dotShirt], sizes: TOPS, colors: ["أزرق"], attributes: a([["الخامة", "شامبري قطن"]]),
    description: "قميص شامبري بنقط صغيرة، يتلبس مقفول أو مفتوح على تيشيرت." },
  { slug: "white-oxford-shirt", cat: "shirts", featured: true, age: 64, name: "قميص أكسفورد أبيض", price: 849, stock: 37, weight: 0.4,
    images: [PH.oxford], sizes: TOPS, colors: ["أبيض"], attributes: a([["الخامة", "قطن أكسفورد"], ["القصّة", "سليم"]]),
    description: "القميص الأبيض الأساسي: ياقة بزراير وقماش أكسفورد ما بيتكرمش بسهولة." },
  { slug: "sky-shirt", cat: "shirts", age: 100, name: "قميص سماوي رسمي", price: 829, compareAt: 950, stock: 12, weight: 0.4,
    images: [PH.skyShirt], sizes: TOPS, colors: ["سماوي"], attributes: a([["الخامة", "قطن بوبلين"]]),
    description: "قميص رسمي سماوي للشغل والمناسبات." },
  // Shoes
  { slug: "chunky-sneakers", cat: "shoes", featured: true, age: 2, name: "كوتشي شانكي ملوّن", price: 1890, stock: 14, weight: 1.0,
    images: [PH.chunky], sizes: SHOES, colors: ["متعدد الألوان"], attributes: a([["الخامة", "شبك وجلد صناعي"], ["النعل", "مطاط خفيف"]]),
    description: "كوتشي بنعل عالي خفيف وألوان مبهجة، مريح للمشي الطويل." },
  { slug: "canvas-sneakers", cat: "shoes", age: 58, name: "كوتشي كانفاس نبيتي", price: 990, compareAt: 1200, stock: 3, weight: 0.8,
    images: [PH.canvasShoe], sizes: SHOES, colors: ["نبيتي"], attributes: a([["الخامة", "كانفاس وشمواه"]]),
    description: "كوتشي كاجوال برباط ونعل أبيض." },
  // Bags & accessories
  { slug: "red-handbag", cat: "bags", age: 36, name: "شنطة يد جلد حمرا", price: 1350, stock: 9, weight: 0.7,
    images: [PH.handbag], attributes: a([["الخامة", "جلد صناعي لامع"], ["المقاس", "٢٥ × ١٨ سم"]]),
    description: "شنطة يد بقفل معدن وحزام كتف بيتشال." },
  { slug: "navy-backpack", cat: "bags", age: 84, name: "شنطة ضهر كحلي", price: 790, stock: 30, weight: 0.6,
    images: [PH.backpack], attributes: a([["السعة", "18 لتر"], ["الخامة", "قماش مقاوم للمية"]]),
    description: "شنطة ضهر بسيطة بجيب لابتوب ١٤ بوصة." },
  { slug: "white-cap", cat: "bags", age: 50, name: "كاب أبيض", price: 249, stock: 55, weight: 0.1,
    images: [PH.cap], attributes: a([["المقاس", "مقاس واحد بيتظبط"]]),
    description: "كاب أبيض بشبك من ورا وقفل بيتظبط." },
  { slug: "gold-necklace", cat: "bags", age: 72, name: "سلسلة ستانلس دهبي", price: 320, compareAt: 400, stock: 44, weight: 0.05,
    images: [PH.necklace], attributes: a([["الخامة", "ستانلس ستيل مطلي"], ["الطول", "45 سم"]]),
    description: "سلسلة رفيعة ما بتصدّيش وما بتسوّدش مع المية." },
];

// The first banner leads the slideshow; the second is the «اشتري اللوك» photo.
const BANNERS = [
  { title: "تخفيضات الشتا لحد ٢٠٪", subtitle: "جواكت وهوديز وجينز بأسعار الموسم، والكمية محدودة.", cta: "تسوّق العروض", photo: PH.shopper, link: { type: "CATEGORY", cat: "jackets" } },
  { title: "لوك الويك إند", subtitle: "تيشيرت أبيض، جينز، كوتشي، وجاكيت فوقهم. خده كامل.", cta: "شوف اللوك", photo: PH.camelLook, link: { type: "CATEGORY", cat: "tshirts" } },
  { title: "أساسيات كل يوم", subtitle: "قطع بيسك بتتلبس مع كل حاجة، من ٢٤٩ جنيه.", cta: "تسوّق الأساسيات", photo: PH.rack, link: { type: "CATEGORY", cat: "tshirts" } },
  { title: "فساتين المناسبات", subtitle: "فساتين ماكسي وصيفي، ومقاسات من S لـ XL.", cta: "شوف الفساتين", photo: PH.coatCity, link: { type: "CATEGORY", cat: "dresses" } },
];

const REVIEWS = [
  ["basic-white-tee", "أحمد سمير", 5, "أحسن تيشيرت أبيض جبته", "القطن تقيل وما وسعش بعد الغسيل، أخدت منه ٣."],
  ["basic-white-tee", "مريم خالد", 4, null, "المقاس مظبوط بس كنت أتمنى يبقى أطول شوية."],
  ["slim-jeans", "كريم عادل", 5, "مريح جدًا", "الستريتش مريح ومقاس ٣٢ جه مظبوط بالظبط."],
  ["red-maxi-dress", "نور الهدى", 5, null, "الفستان أحلى من الصور ووصل متغلّف حلو."],
  ["leather-jacket", "يوسف مجدي", 5, "شكله غالي", "الخامة ناعمة والسوستة تقيلة، يستاهل."],
  ["chunky-sneakers", "سلمى حسن", 4, null, "مريح جدًا في المشي، بس المقاس كبير نص نمرة."],
];

const THEME_CONFIG = {
  presetId: "clothes",
  sectionContent: {
    offerStrip: { items: ["شحن مجاني فوق ١٠٠٠ جنيه", "استبدال خلال ١٤ يوم", "الدفع عند الاستلام", "قيس قبل ما تدفع"] },
    urgency: { headline: "خصومات لفترة محدودة", timerEndDate: "2027-03-31T21:59:00.000Z", timerLabel: "العرض بيخلص خلال", showStockBadge: true },
    whyChooseUs: {
      headline: "ليه تشتري من كلوز؟",
      cards: [
        { icon: "🚚", title: "توصيل سريع", description: "خلال ٢–٥ أيام لأي محافظة." },
        { icon: "📏", title: "قيس قبل ما تدفع", description: "المندوب بيستنى لحد ما تقيس." },
        { icon: "↩️", title: "استبدال سهل", description: "خلال ١٤ يوم لو المقاس مش مظبوط." },
        { icon: "💵", title: "ادفع عند الاستلام", description: "أو كارت أو محفظة، زي ما يريحك." },
      ],
    },
    testimonials: {
      headline: "قالوا عن كلوز",
      items: [
        { name: "أحمد سمير", text: "طلبت ٣ تيشيرتات وجينز ووصلوا تاني يوم، والمقاسات مظبوطة.", rating: 5 },
        { name: "نور الهدى", text: "قست الفستان قدام المندوب وما احتجتش أستبدل. تجربة حلوة.", rating: 5 },
        { name: "كريم عادل", text: "الأسعار حلوة والخامات أحسن من محلات كتير.", rating: 5 },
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
        name: "كلوز — متجر تجريبي",
        password: hash,
        passwordAlgo: "argon2id",
        businessType: "ملابس وأزياء",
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
          name: "كلوز",
          slug: SLUG,
          userId: owner.id,
          subscriptionStatus: "ACTIVE",
          subscriptionEndsAt: yearOut,
          autoRenew: false,
          planSelected: true,
          ...(plan && { planId: plan.id }),
          onboardingCompleted: true,
          businessCategory: "ملابس وأزياء",
          settings: {
            create: {
              themeId: "clothes",
              themeConfig: THEME_CONFIG,
              fontId: "cairo",
              navbarVariant: "default",
              storeLanguage: "ar",
              shippingPrice: 5000,
              description: "ملابس رجالي وحريمي: تيشيرتات وجينز وجواكت وفساتين وشوزات. ده متجر تجريبي من كاشو لعرض ثيم «كاشو كلوز»: المنتجات للعرض بس والطلبات منه مش هتتنفّذ.",
              announcementText: "متجر تجريبي لعرض ثيم كاشو كلوز — الطلبات مش هتتنفّذ | شحن مجاني فوق ١٠٠٠ جنيه | قيس قبل ما تدفع | استبدال خلال ١٤ يوم",
              seoTitle: "كلوز — ملابس رجالي وحريمي (متجر تجريبي)",
              seoDescription: "متجر تجريبي من كاشو لعرض ثيم «كاشو كلوز» لمحلات الملابس.",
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
            sku: `CL-${String(i + 1).padStart(3, "0")}`,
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
          { storeId, name: "القاهرة والجيزة", price: 5000, estimatedDays: 2, sortOrder: 0 },
          { storeId, name: "باقي المحافظات", price: 7500, estimatedDays: 5, sortOrder: 1 },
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
