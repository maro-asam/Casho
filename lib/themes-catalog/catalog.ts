// Casho Themes (casho.store/themes): the public catalog of store themes.
//
// Marketing copy only — names, taglines, what each theme does — in Arabic and
// English, with the theme's colors for its cards. The themes themselves live
// in constants/store-themes.ts; catalog.test.ts keeps the two in step (every
// theme open to all stores is listed, fields match the preset's categories).
// Pure data: no DB, no runtime i18n, safe in client components.

export type Lang = "ar" | "en";
export type Bi = { ar: string; en: string };

export type ThemeFieldId =
  | "general"
  | "fashion"
  | "electronics"
  | "beauty"
  | "food"
  | "home"
  | "health"
  | "sports"
  | "grocery"
  | "jewelry"
  | "digital"
  | "gifts"
  | "books";

export const THEME_FIELDS: Record<ThemeFieldId, Bi> = {
  general: { ar: "أي مجال", en: "Any field" },
  fashion: { ar: "ملابس وأزياء", en: "Fashion" },
  electronics: { ar: "إلكترونيات", en: "Electronics" },
  beauty: { ar: "تجميل وعناية", en: "Beauty" },
  food: { ar: "أكل ومشروبات", en: "Food & drink" },
  home: { ar: "البيت والأثاث", en: "Home" },
  health: { ar: "صحة وصيدليات", en: "Health" },
  sports: { ar: "رياضة", en: "Sports" },
  grocery: { ar: "سوبر ماركت", en: "Grocery" },
  jewelry: { ar: "مجوهرات وإكسسوار", en: "Jewelry" },
  digital: { ar: "منتجات رقمية", en: "Digital" },
  gifts: { ar: "هدايا", en: "Gifts" },
  books: { ar: "كتب ومكتبات", en: "Books & stationery" },
};

/** Order of the field filter on the themes page. */
export const THEME_FIELD_ORDER: ThemeFieldId[] = ["fashion", "electronics", "beauty", "jewelry", "home", "food", "grocery", "health", "sports", "gifts", "books", "digital", "general"];

/** The look of a theme, for the style filter on the themes page. */
export type ThemeStyleId = "clean" | "elegant" | "bold" | "playful";

export const THEME_STYLES: Record<ThemeStyleId, Bi> = {
  clean: { ar: "بسيط ونضيف", en: "Clean" },
  elegant: { ar: "هادي وفخم", en: "Elegant" },
  bold: { ar: "جريء وقوي", en: "Bold" },
  playful: { ar: "بشخصية وروح", en: "Full of character" },
};

export const THEME_STYLE_ORDER: ThemeStyleId[] = ["clean", "elegant", "bold", "playful"];

export type ThemeColors = { bg: string; fg: string; primary: string; accent: string; serif?: boolean; arch?: boolean; dark?: boolean };

export type CatalogTheme = {
  id: string;
  name: Bi;
  /** One line: the look and who it's for. */
  tagline: Bi;
  /** A short paragraph for the theme page (and its search description). */
  about: Bi;
  /** What the theme does, one feature per line. */
  highlights: { ar: string[]; en: string[] };
  /** Who it suits, as a short phrase ("محلات الملابس"). */
  bestFor: Bi;
  fields: ThemeFieldId[];
  style: ThemeStyleId;
  colors: ThemeColors;
  /**
   * Slug of the Casho demo store that shows it (`<slug>.casho.store`). Its real
   * screenshots are public/themes/<id>-desktop.webp, -mobile.webp and -og.jpg.
   */
  demo: string;
};

export const THEME_CATALOG: CatalogTheme[] = [
  {
    id: "default",
    name: { ar: "كلاسيك", en: "Classic" },
    tagline: { ar: "نضيف وواضح، ينفع لأي حاجة.", en: "Clean and clear, for anything." },
    about: {
      ar: "ثيم كاشو الأساسي: تصميم نضيف واحترافي بيخلي منتجاتك هي البطل. ألوانه بتمشي ورا لون البراند بتاعك، وكل جزء فيه بيتظبط من الاستوديو من غير كود.",
      en: "Casho's core theme: a clean, professional design that puts your products first. Its colors follow your brand color, and every part is set from the Studio without code.",
    },
    highlights: {
      ar: ["ألوانه بتتبني من لون البراند بتاعك", "بانر رئيسي وأقسام ومنتجات مميزة جاهزين", "مناسب لأي عدد منتجات", "فاتح وغامق"],
      en: ["Colors built from your brand color", "Hero banner, categories and featured products ready", "Fits any catalog size", "Light and dark"],
    },
    bestFor: { ar: "أي متجر بيبدأ", en: "Any store getting started" },
    fields: ["general", "electronics", "food", "home"],
    style: "clean",
    colors: { bg: "#ffffff", fg: "#0a0d1a", primary: "#2563eb", accent: "#eff6ff" },
    demo: "rokn",
  },
  {
    id: "riwaq",
    name: { ar: "رواق", en: "Riwaq" },
    tagline: { ar: "ورق وحبر وأقواس، شكل مجلة.", en: "Paper, ink and arches, like a magazine." },
    about: {
      ar: "رواق ثيم تحريري هادي: خلفية ورق، خطوط حبر، وصور في أقواس. بيدي متجرك إحساس البوتيك والمجلة، ومناسب للبراندات اللي عايزة شكل راقي.",
      en: "Riwaq is a calm editorial theme: paper backgrounds, ink lines and photos in arches. It gives your store a boutique, magazine feel for brands that want an elegant look.",
    },
    highlights: {
      ar: ["صور في أقواس وخطوط سيريف", "إحساس مجلة وبوتيك", "مناسب للتجميل والأزياء والبيت", "فاتح وغامق"],
      en: ["Arched photos and serif type", "A magazine, boutique feel", "Suits beauty, fashion and home", "Light and dark"],
    },
    bestFor: { ar: "براندات التجميل والأزياء", en: "Beauty and fashion brands" },
    fields: ["fashion", "beauty", "home", "general"],
    style: "elegant",
    colors: { bg: "#f2ece1", fg: "#1d1a16", primary: "#a8432a", accent: "#efd9cb", serif: true, arch: true },
    demo: "nadaa",
  },
  {
    id: "mada",
    name: { ar: "مدى", en: "Mada" },
    tagline: { ar: "أخضر جريء ومربعات موديولار.", en: "Bold green and modular blocks." },
    about: {
      ar: "مدى ثيم موديولار بألوان صنوبري وأخضر ليموني: كل قسم بلوك واضح، والتصميم جريء ومنظم. مناسب للبراندات الشابة اللي عايزة تبان مختلفة.",
      en: "Mada is a modular theme in pine and chartreuse: every section is a clear block, bold and organized. Made for young brands that want to stand out.",
    },
    highlights: {
      ar: ["تصميم موديولار ببلوكات واضحة", "ألوان جريئة بتلفت النظر", "مناسب لأكتر من مجال", "فاتح وغامق"],
      en: ["Modular layout in clear blocks", "Bold, eye-catching colors", "Fits many fields", "Light and dark"],
    },
    bestFor: { ar: "البراندات الشابة", en: "Young brands" },
    fields: ["fashion", "beauty", "electronics", "home", "general"],
    style: "bold",
    colors: { bg: "#f7f7f4", fg: "#121714", primary: "#123b30", accent: "#d5ee6a" },
    demo: "share3",
  },
  {
    id: "dune",
    name: { ar: "كاشو ديون", en: "Casho Dune" },
    tagline: { ar: "سيريف هادي وصور مربعة.", en: "Quiet serif and square media." },
    about: {
      ar: "ديون ثيم تحريري بخط سيريف وصور مربعة ومساحات واسعة. بيخلي كل منتج يتعرض زي صفحة في كتالوج، ومناسب لأي مجال عايز شكل هادي وفخم.",
      en: "Dune is an editorial theme with serif type, square photos and generous space. Every product reads like a catalog page, for any field that wants a calm, premium look.",
    },
    highlights: {
      ar: ["خط سيريف ومساحات واسعة", "صور مربعة منظمة", "عرض المنتج زي الكتالوج", "فاتح وغامق"],
      en: ["Serif type and generous space", "Tidy square photos", "Catalog-style product pages", "Light and dark"],
    },
    bestFor: { ar: "أي براند عايز شكل فخم", en: "Any brand going premium" },
    fields: ["general", "fashion", "beauty", "home", "electronics", "food"],
    style: "elegant",
    colors: { bg: "#f7f7f7", fg: "#2a2a28", primary: "#2a2a28", accent: "#c7b8a1", serif: true },
    demo: "dabgha",
  },
  {
    id: "maximize",
    name: { ar: "ماكسيمايز", en: "Maximize" },
    tagline: { ar: "معمول للكتالوجات الكبيرة.", en: "Built for big catalogs." },
    about: {
      ar: "ماكسيمايز للمتاجر اللي عندها منتجات كتير: قائمة أقسام كبيرة، بحث واضح، وشبكات منتجات كثيفة بتوري أكبر عدد في أقل مساحة. مناسب للإلكترونيات والمتاجر الشاملة.",
      en: "Maximize is for stores with many products: a large category menu, clear search and dense product grids that show the most in the least space. Great for electronics and general stores.",
    },
    highlights: {
      ar: ["قائمة أقسام كبيرة", "شبكات منتجات كثيفة", "بحث واضح فوق", "مناسب لمئات المنتجات"],
      en: ["Large category menu", "Dense product grids", "Prominent search", "Handles hundreds of products"],
    },
    bestFor: { ar: "الكتالوجات الكبيرة والإلكترونيات", en: "Large catalogs and electronics" },
    fields: ["electronics", "general", "home", "beauty", "fashion"],
    style: "clean",
    colors: { bg: "#ffffff", fg: "#100f0f", primary: "#0b7f6f", accent: "#e3f4f1" },
    demo: "watt",
  },
  {
    id: "cello",
    name: { ar: "تشيلو", en: "Cello" },
    tagline: { ar: "كحلي وأصفر، للإلكترونيات.", en: "Navy and yellow, for electronics." },
    about: {
      ar: "تشيلو ثيم إلكترونيات بألوان كحلي وأصفر: عروض واضحة، شارات خصم، وتقسيم بيساعد العميل يوصل للجهاز اللي عايزه بسرعة.",
      en: "Cello is an electronics theme in navy and yellow: clear deals, discount badges and a structure that gets shoppers to the device they want fast.",
    },
    highlights: {
      ar: ["عروض وشارات خصم واضحة", "تقسيم مناسب للأجهزة", "ألوان بتلفت النظر", "فاتح وغامق"],
      en: ["Clear deals and discount badges", "Structure made for devices", "Eye-catching colors", "Light and dark"],
    },
    bestFor: { ar: "محلات الموبايلات والأجهزة", en: "Phone and gadget shops" },
    fields: ["electronics", "general", "home", "fashion"],
    style: "bold",
    colors: { bg: "#f8f8f8", fg: "#202020", primary: "#1447e6", accent: "#ffd23f" },
    demo: "ranna",
  },
  {
    id: "medical",
    name: { ar: "كاشو ميديكال", en: "Casho Medical" },
    tagline: { ar: "طبي وهادي، للصيدليات.", en: "Clinical and calm, for pharmacies." },
    about: {
      ar: "ميديكال ثيم صيدليات بلون تيل هادي: العميل يبعت الروشتة أو يسأل الصيدلي على واتساب من المتجر. ولو متجرك مش طبي، تقفل الأجزاء الطبية بزرار ويفضل شكله النضيف.",
      en: "Medical is a pharmacy theme in calm teal: shoppers send a prescription or ask the pharmacist on WhatsApp from the store. Not a medical store? Switch the medical parts off and keep the clean look.",
    },
    highlights: {
      ar: ["ابعت الروشتة على واتساب", "اسأل الصيدلي من صفحة المنتج", "تقفل الأجزاء الطبية بزرار", "فاتح وغامق"],
      en: ["Send a prescription on WhatsApp", "Ask the pharmacist from the product page", "Medical parts switch off", "Light and dark"],
    },
    bestFor: { ar: "الصيدليات ومنتجات العناية", en: "Pharmacies and care products" },
    fields: ["health", "beauty", "general"],
    style: "clean",
    colors: { bg: "#f4f8f8", fg: "#0f2a2e", primary: "#0a6c74", accent: "#e3f3f1" },
    demo: "nabda",
  },
  {
    id: "gym",
    name: { ar: "كاشو جيم", en: "Casho Gym" },
    tagline: { ar: "أسود وأحمر، مكملات وأدوات جيم.", en: "Black and red, supplements and gear." },
    about: {
      ar: "جيم ثيم قوي بالأسود والأحمر للمكملات وأدوات التمرين: النكهات وحاسبة البروتين بيظهروا لوحدهم لما يكون عندك مكملات، والكلام محايد يناسب أي متجر رياضي.",
      en: "Gym is a strong black-and-red theme for supplements and training gear: flavors and a protein calculator appear by themselves when you sell supplements, with neutral copy for any sports store.",
    },
    highlights: {
      ar: ["حاسبة بروتين للعميل", "اختيار النكهة للمكملات", "شكل رياضي قوي", "غامق وفاتح"],
      en: ["A protein calculator for shoppers", "Flavor picker for supplements", "A strong sporty look", "Dark and light"],
    },
    bestFor: { ar: "المكملات وأدوات الجيم", en: "Supplements and gym gear" },
    fields: ["sports", "health", "general"],
    style: "bold",
    colors: { bg: "#0b0b0d", fg: "#f5f3ef", primary: "#e10600", accent: "#efece6", dark: true },
    demo: "hadeed",
  },
  {
    id: "market",
    name: { ar: "كاشو ماركت", en: "Casho Market" },
    tagline: { ar: "برتقالي، للسوبر ماركت والأكشاك.", en: "Orange, for supermarkets and kiosks." },
    about: {
      ar: "ماركت ثيم سوبر ماركت بروح Apple: العميل يزوّد الكمية من الكارت على طول، وشريط تابات تحت على الموبايل زي التطبيقات، ووضع فاتح وغامق يختاره العميل.",
      en: "Market is a supermarket theme in Apple's spirit: shoppers change quantities right on the card, a phone tab bar works like an app, and shoppers pick light or dark.",
    },
    highlights: {
      ar: ["الكمية بتتغير من الكارت", "شريط تابات على الموبايل", "العميل يختار فاتح أو غامق", "مناسب للطلبات المتكررة"],
      en: ["Quantity steppers on cards", "A phone tab bar", "Shoppers pick light or dark", "Made for repeat orders"],
    },
    bestFor: { ar: "السوبر ماركت والأكشاك", en: "Supermarkets and kiosks" },
    fields: ["grocery", "food"],
    style: "clean",
    colors: { bg: "#ffffff", fg: "#1d1d1f", primary: "#f26a00", accent: "#f5f5f7" },
    demo: "baqala",
  },
  {
    id: "stage",
    name: { ar: "كاشو ستيدج", en: "Casho Stage" },
    tagline: { ar: "روح Apple، للبراندات وأي مجال.", en: "Apple's spirit, for brands and any field." },
    about: {
      ar: "ستيدج بيعرض منتجاتك بأسلوب متاجر Apple: أشرطة فاتحة ورمادي وليلي، عناوين بلونين، صفحة شراء مرتبة، وقسم سبوتلايت بيثبت المنتج وانت بتنزل.",
      en: "Stage shows your products the way Apple's store does: light, gray and night bands, two-tone headlines, a tidy buy page and a Spotlight section that pins the product as you scroll.",
    },
    highlights: {
      ar: ["عناوين بلونين وأشرطة متبادلة", "صفحة شراء بأسلوب Apple", "قسم سبوتلايت بيتثبت مع النزول", "فاتح وغامق"],
      en: ["Two-tone headlines and alternating bands", "An Apple-style buy page", "A scroll-pinned Spotlight section", "Light and dark"],
    },
    bestFor: { ar: "البراندات اللي عندها منتج بطل", en: "Brands with a hero product" },
    fields: ["general", "fashion", "electronics", "beauty", "home"],
    style: "clean",
    colors: { bg: "#f5f5f7", fg: "#1d1d1f", primary: "#0071e3", accent: "#000000" },
    demo: "fawh",
  },
  {
    id: "qirat",
    name: { ar: "كاشو قيراط", en: "Casho Qirat" },
    tagline: { ar: "سيريف ودهبي، للمجوهرات والإكسسوارات.", en: "Serif and gold, for jewelry and accessories." },
    about: {
      ar: "قيراط متجرك كأنه فاترينة صايغ: خلفيات لؤلؤي وشامبين، خطوط ذهبية رفيعة، القطع على أطباق منوّرة بلمعة، ألوان المعدن، دليل مقاسات الخواتم، ومفضلة بتتبعت على واتساب.",
      en: "Qirat turns your store into a jeweler's vitrine: pearl and champagne bands, fine gold lines, pieces on lit plates with a glint, metal swatches, a ring size guide and a wishlist sent over WhatsApp.",
    },
    highlights: {
      ar: ["القطع على أطباق منوّرة بلمعة", "دليل مقاسات الخواتم", "مفضلة بتتبعت على واتساب", "قسم «اختار هدية»", "فاتح وغامق"],
      en: ["Pieces on lit plates with a glint", "A ring size guide", "A wishlist sent over WhatsApp", "A gift finder section", "Light and dark"],
    },
    bestFor: { ar: "محلات المجوهرات والإكسسوار", en: "Jewelers and accessory shops" },
    fields: ["jewelry", "fashion", "beauty"],
    style: "elegant",
    colors: { bg: "#fbf9f5", fg: "#1f1a14", primary: "#1f1a14", accent: "#b08d57", serif: true },
    demo: "qirat",
  },
  {
    id: "arena",
    name: { ar: "كاشو أرينا", en: "Casho Arena" },
    tagline: { ar: "بنفسجي متوهج، لشحن الألعاب والتطبيقات.", en: "Glowing violet, for game and app top-ups." },
    about: {
      ar: "أرينا متجر شحن بشكل تطبيق: كل لعبة قسم بسعر «يبدأ من»، وصفحة اللعبة هي الطلب نفسه: اختار الباقة، اكتب الـ ID، وأكّد. ولمحلات الأكواد وكروت الهدايا تقفل خانة الـ ID.",
      en: "Arena is a top-up store that feels like an app: each game is a category with a 'from' price, and the game page is the order itself — pick a package, type the player ID, confirm. Code and gift-card stores can drop the ID.",
    },
    highlights: {
      ar: ["صفحة اللعبة هي الطلب", "خانة الـ Player ID في الطلب", "قائمة جانبية وشريط تابات", "غامق وفاتح"],
      en: ["The game page is the order", "Player ID right in the order", "Side menu and tab bar", "Dark and light"],
    },
    bestFor: { ar: "شحن الألعاب والكروت", en: "Game top-ups and cards" },
    fields: ["digital", "electronics", "general"],
    style: "bold",
    colors: { bg: "#080512", fg: "#f6f1ff", primary: "#a855f7", accent: "#e879f9", dark: true },
    demo: "shahna",
  },
  {
    id: "bunn",
    name: { ar: "كاشو بُن", en: "Casho Bunn" },
    tagline: { ar: "كرافت وإسبريسو، للقهوة والمحامص.", en: "Kraft and espresso, for coffee roasters." },
    about: {
      ar: "بُن متجرك كأنه المحمصة: كارت زي ليبل الكيس بالمنشأ ونكهات القهوة ومقياس التحميص، اختيار الطحنة للبن، حاسبة جرعات، وخريطة حزام القهوة. كله بيتقري من بيانات منتجاتك.",
      en: "Bunn turns your store into the roastery: a bag-label card with origin, tasting notes and a roast meter, a grind picker for beans, a dose calculator and a coffee-belt map — all read from your products.",
    },
    highlights: {
      ar: ["كارت ليبل بالمنشأ والنكهات", "مقياس تحميص من ٥ حبات", "اختيار الطحنة", "حاسبة جرعات وخريطة المنشأ", "فاتح وغامق"],
      en: ["Label cards with origin and notes", "A five-bean roast meter", "A grind picker", "Dose calculator and origins map", "Light and dark"],
    },
    bestFor: { ar: "المحامص والكافيهات", en: "Roasters and cafés" },
    fields: ["food", "home"],
    style: "playful",
    colors: { bg: "#f6f1e8", fg: "#22160f", primary: "#2b1a12", accent: "#c4813e" },
    demo: "qahwa",
  },
  {
    id: "marsam",
    name: { ar: "كاشو مَرسم", en: "Casho Marsam" },
    tagline: { ar: "ملف تصميم، للمصممين والخدمات الرقمية.", en: "A design file, for designers and digital services." },
    about: {
      ar: "مرسم متجرك كأنه ملف تصميم: كانفس منقّط بمساطر، كل منتج فريم باسمه وسعره، مؤشرات متعاونين، وصفحة منتج زي الـ Inspector بمدة التسليم والتعديلات. وللخدمات بريف يكتبه العميل.",
      en: "Marsam turns your store into a design file: a dotted canvas with rulers, every product a named frame with its price, collaborators' pointers and an inspector-style product page with delivery time and revisions. Services get a brief.",
    },
    highlights: {
      ar: ["كل منتج فريم باسمه وسعره", "مدة التسليم والتعديلات في صفحة المنتج", "بريف العميل للخدمات", "قسم باقات وخطوات الشغل", "فاتح وغامق"],
      en: ["Every product a named frame", "Delivery time and revisions on the page", "A client brief for services", "Packages and process sections", "Light and dark"],
    },
    bestFor: { ar: "المصممين والاستوديوهات", en: "Designers and studios" },
    fields: ["digital", "general"],
    style: "playful",
    colors: { bg: "#f2f1ed", fg: "#111113", primary: "#111113", accent: "#2f5bff" },
    demo: "lawha",
  },
  {
    id: "hendam",
    name: { ar: "كاشو هِندام", en: "Casho Hendam" },
    tagline: { ar: "صور حملات ومقاسات، لبراندات الملابس.", en: "Campaign photos and sizing, for clothing brands." },
    about: {
      ar: "هندام موقع بيت أزياء: حملة على الشاشة كلها بقطع الموسم المتاحة، لوكات طويلة، تاجات خصم بالمبلغ الحقيقي، ألوان من أسمائها، جدول مقاسات، وقسم «اعرف مقاسك» من الطول والوزن.",
      en: "Hendam is a fashion house's site: a full-screen campaign with the season's in-stock pieces, tall look tiles, sale tags with the real amount, colors from their names, a size chart and a find-your-size section.",
    },
    highlights: {
      ar: ["حملة على الشاشة كلها بقطع متاحة", "جدول مقاسات حريمي ورجالي", "«اعرف مقاسك» من الطول والوزن", "تاج «وفّر» بالمبلغ الحقيقي", "فاتح وغامق"],
      en: ["Full-screen campaign with shoppable pieces", "Women's and men's size charts", "Find your size from height and weight", "Sale tags with the real saving", "Light and dark"],
    },
    bestFor: { ar: "براندات الملابس", en: "Clothing brands" },
    fields: ["fashion", "sports", "general"],
    style: "elegant",
    colors: { bg: "#ffffff", fg: "#26313b", primary: "#26313b", accent: "#b4553a" },
    demo: "naseej",
  },
  {
    id: "farha",
    name: { ar: "كاشو فَرحة", en: "Casho Farha" },
    tagline: { ar: "علب هدايا وكارت إهداء، لمحلات الهدايا.", en: "Wrapped boxes and gift cards, for gift shops." },
    about: {
      ar: "فرحة متجرك كأنه الهدية نفسها: شريطة ساتان بلونك رابطة الصفحة، الأسعار على تاجات معلقة، كارت إهداء في صفحة المنتج، «لمّح» على واتساب، وقسم بأقرب أربع مناسبات من التقويم الحقيقي.",
      en: "Farha makes the store the gift itself: a satin ribbon in your color ties the page, prices hang on gift tags, a gift card on the product page, hints on WhatsApp and the next four occasions from the real calendar.",
    },
    highlights: {
      ar: ["كارت إهداء مكتوب في الطلب", "الأسعار على تاجات هدايا", "«لمّح» للهدية على واتساب", "قسم المناسبات الجاية", "فاتح وغامق"],
      en: ["A written gift card on the order", "Prices on gift tags", "Hint a gift on WhatsApp", "An upcoming occasions section", "Light and dark"],
    },
    bestFor: { ar: "محلات الهدايا والورد", en: "Gift and flower shops" },
    fields: ["gifts", "beauty", "food", "home", "general"],
    style: "playful",
    colors: { bg: "#fffaf6", fg: "#2e1520", primary: "#3b1426", accent: "#b81f43" },
    demo: "fiyonka",
  },
  {
    id: "nesma",
    name: { ar: "كاشو نَسمة", en: "Casho Nesma" },
    tagline: { ar: "بانراتك زي ما صممتها، لأي مجال.", en: "Your banners exactly as designed, for any field." },
    about: {
      ar: "نسمة معمول للتاجر اللي بيصمم بانراته وصور أقسامه بالكلام جواها: كل صورة بتظهر كاملة بشكلها من غير قص، والصور العريضة بتاخد أعمدة أكبر، وكل كارت فيه زرار إضافة.",
      en: "Nesma is for merchants who design their own banners and category art with the words inside: every picture shows whole at its own shape, never cropped, wide art gets larger columns, and every card has an add button.",
    },
    highlights: {
      ar: ["البانرات بتظهر كاملة من غير قص", "نسخة للموبايل من كل بانر", "الصور العريضة بتاخد أعمدة أكبر", "زرار إضافة على كل كارت", "فاتح وغامق"],
      en: ["Banners show whole, never cropped", "A phone version for every banner", "Wide art gets larger columns", "An add button on every card", "Light and dark"],
    },
    bestFor: { ar: "اللي بيصمم بانراته بنفسه", en: "Merchants who design their own banners" },
    fields: ["general", "jewelry", "gifts", "fashion", "beauty", "home"],
    style: "elegant",
    colors: { bg: "#fbf8f3", fg: "#1c3550", primary: "#1f4568", accent: "#d29a3a" },
    demo: "shamaa",
  },
  {
    id: "beit",
    name: { ar: "كاشو بيت", en: "Casho Beit" },
    tagline: { ar: "أوضة كاملة وقطعها بأسعارها، لمحلات الأثاث.", en: "A whole room, its pieces priced, for furniture stores." },
    about: {
      ar: "بيت متجرك كأنه معرض أثاث: كل بانر أوضة كاملة على الشاشة عليها القطع المتاحة كتاجات أسعار، الأقسام أوض بعدد القطع، وكارت مواصفات بيرسم العرض والعمق والارتفاع.",
      en: "Beit turns your store into a showroom: each banner is a whole room on the full screen with real in-stock pieces as price tags, categories are rooms with their piece counts, and a spec card draws width, depth and height.",
    },
    highlights: {
      ar: ["الأوضة كاملة بقطعها وأسعارها", "الأقسام أوض بعدد القطع", "كارت مواصفات بالمقاسات مرسومة", "الخامة والضمان في صفحة المنتج", "فاتح وغامق"],
      en: ["A whole room with its priced pieces", "Categories as rooms with counts", "A spec card that draws dimensions", "Material and warranty on the page", "Light and dark"],
    },
    bestFor: { ar: "محلات ومعارض الأثاث", en: "Furniture stores and showrooms" },
    fields: ["home", "general"],
    style: "elegant",
    colors: { bg: "#f5efe6", fg: "#2a1f17", primary: "#2a1f17", accent: "#a0683a" },
    demo: "beit",
  },
  {
    id: "waraq",
    name: { ar: "كاشو ورق", en: "Casho Waraq" },
    tagline: { ar: "كشكول مفتوح وورق ملاحظات، للمكتبات وأي مجال.", en: "An open notebook and sticky notes, for stationers and any field." },
    about: {
      ar: "ورق متجرك كأنه المكتب: هيرو كشكول سلك مفتوح، الأقسام ورق ملاحظات لاصق، المنتجات كروت فهرس، وهايلايتر ورا كل عنوان. ومعاه شكل الكتب وقسم «جهّز طلبك» اللي بيضيف من كل قسم قطعة بضغطة.",
      en: "Waraq turns your store into the desk: an open spiral notebook hero, sticky-note categories, index-card products and a highlighter behind every title. Plus a book look and a 'build your order' section that adds one item per category in a tap.",
    },
    highlights: {
      ar: ["هيرو كشكول مفتوح", "الأقسام ورق ملاحظات", "شكل غلاف وبيانات للكتب", "«جهّز طلبك» بضغطة واحدة", "فاتح وغامق"],
      en: ["An open notebook hero", "Sticky-note categories", "A cover look and details for books", "Build your order in one tap", "Light and dark"],
    },
    bestFor: { ar: "المكتبات ومحلات الأدوات المكتبية", en: "Bookshops and stationers" },
    fields: ["books", "general", "digital"],
    style: "playful",
    colors: { bg: "#fbf8f1", fg: "#1b2540", primary: "#23367a", accent: "#d9412b" },
    demo: "waraq",
  },
  {
    id: "clothes",
    name: { ar: "كاشو كلوز", en: "Casho Clothes" },
    tagline: { ar: "المقاس من الكارت واشتري اللوك، لمحلات الملابس.", en: "Sizes on the card, shop the look, for clothing stores." },
    about: {
      ar: "كلوز ثيم ملابس فيه كل أدوات البيع: العميل يختار مقاسه ويضيف من الكارت، «فاضل كام قطعة» من مخزونك الحقيقي، «اشتري اللوك» بسعره كامل، تابات للأقسام، ميعاد وصول الطلب، وزرار شراء ثابت تحت.",
      en: "Clothes is a clothing theme with every selling tool: shoppers pick a size and add from the card, 'only N left' from your real stock, shop the look at its full price, category tabs, the delivery date and a sticky buy button.",
    },
    highlights: {
      ar: ["المقاس بيتضاف من الكارت", "«اشتري اللوك» بسعره كامل", "«فاضل كام قطعة» من المخزون الحقيقي", "ميعاد وصول الطلب في صفحة المنتج", "شريط إعلانات بيتحرك", "فاتح وغامق"],
      en: ["Sizes add right from the card", "Shop the look at its full price", "'Only N left' from real stock", "Delivery date on the product page", "A moving announcement bar", "Light and dark"],
    },
    bestFor: { ar: "محلات الملابس والشوزات", en: "Clothing and shoe stores" },
    fields: ["fashion", "sports", "general"],
    style: "bold",
    colors: { bg: "#ffffff", fg: "#111111", primary: "#111111", accent: "#ff4d2e" },
    demo: "clothes",
  },
  {
    id: "warsha",
    name: { ar: "كاشو ورشة", en: "Casho Warsha" },
    tagline: { ar: "كل قطعة وبتركب على إيه، لقطع الغيار وأي مجال.", en: "Every part and what it fits, for auto parts and any field." },
    about: {
      ar: "ورشة معمول لأي حاجة بتتشترى حسب الموديل: العميل يختار الماركة والموديل والسنة ويشوف اللي يناسبه بس، والمتجر يفتكر موديله ويكتبله «يناسبك» على الكارت وفي صفحة المنتج. وفيه بحث برقم القطعة وكارت مواصفات زي الكتالوج. ولو منتجاتك ملهاش موديل، بيشتغل كمتجر عادي.",
      en: "Warsha is made for anything bought by what it fits: shoppers pick a make, model and year and see only what suits them, and the store remembers it, marking 'fits yours' on cards and product pages. It searches by part number and shows specs like a catalogue. If your products have no models, it works as a regular store.",
    },
    highlights: {
      ar: ["بحث بالماركة والموديل والسنة", "«يناسبك» على الكارت وصفحة المنتج", "بحث برقم القطعة ونسخه بضغطة", "جدول بالموديلات اللي بيناسبها", "حيطة ماركات بعدد منتجاتها", "فاتح وغامق"],
      en: ["Search by make, model and year", "'Fits yours' on cards and product pages", "Search and copy part numbers", "A table of the models it fits", "A wall of brands with product counts", "Light and dark"],
    },
    bestFor: { ar: "قطع غيار السيارات والإكسسوارات", en: "Auto parts and accessories" },
    fields: ["electronics", "home", "general"],
    style: "bold",
    colors: { bg: "#f4f5f3", fg: "#171b1f", primary: "#171b1f", accent: "#ffb000" },
    demo: "warsha",
  },
];

/** Newest first: the catalog follows the order themes shipped. */
export const NEW_THEME_COUNT = 4;

export function catalogTheme(id: string): CatalogTheme | undefined {
  return THEME_CATALOG.find((t) => t.id === id);
}

export function isNewTheme(id: string): boolean {
  const i = THEME_CATALOG.findIndex((t) => t.id === id);
  return i >= 0 && i >= THEME_CATALOG.length - NEW_THEME_COUNT;
}

export function newestThemes(): CatalogTheme[] {
  return THEME_CATALOG.slice(-NEW_THEME_COUNT).reverse();
}

/**
 * Most used first, by how many stores run each theme; ties (and themes no
 * store uses yet) keep catalog order, newest last. Only themes in the catalog.
 */
export function trendingThemes(usage: Record<string, number>, limit = 6): CatalogTheme[] {
  return THEME_CATALOG.map((t, i) => ({ t, i, n: usage[t.id] ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.t);
}

/** Themes sharing the most fields with `id`, for «ثيمات شبهه». */
export function relatedThemes(id: string, limit = 3): CatalogTheme[] {
  const me = catalogTheme(id);
  if (!me) return [];
  return THEME_CATALOG.filter((t) => t.id !== id)
    .map((t, i) => ({ t, i, n: t.fields.filter((f) => f !== "general" && me.fields.includes(f)).length }))
    .sort((a, b) => b.n - a.n || b.i - a.i)
    .slice(0, limit)
    .map((x) => x.t);
}

/** Fields that at least one theme lists, in filter order. */
export function usedFields(): ThemeFieldId[] {
  return THEME_FIELD_ORDER.filter((f) => THEME_CATALOG.some((t) => t.fields.includes(f)));
}

/** Search across names, taglines and fields in both languages. */
export function matchesQuery(theme: CatalogTheme, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [theme.id, theme.name.ar, theme.name.en, theme.tagline.ar, theme.tagline.en, theme.bestFor.ar, theme.bestFor.en, ...theme.fields.flatMap((f) => [THEME_FIELDS[f].ar, THEME_FIELDS[f].en])]
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
}
