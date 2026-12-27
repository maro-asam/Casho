// ─────────────────────────────────────────────────────────────────────────────
//  Store Theme System — Core TypeScript Types
//  All theme-related types are defined here and used everywhere.
// ─────────────────────────────────────────────────────────────────────────────

// ─── Preset IDs ──────────────────────────────────────────────────────────────

export const THEME_PRESET_IDS = ["default", "riwaq", "mada", "dune", "maximize", "cello", "medical", "gym", "market", "stage", "qirat", "arena", "bunn", "marsam", "hendam", "farha", "nesma", "mawj", "beit", "waraq", "clothes", "warsha"] as const;

export type ThemePresetId = (typeof THEME_PRESET_IDS)[number];

export function isThemePresetId(value: unknown): value is ThemePresetId {
  return THEME_PRESET_IDS.includes(value as ThemePresetId);
}

// ─── Theme Categories (by business type) ───────────────────────────────────

export const THEME_CATEGORY_IDS = [
  "general",
  "fashion",
  "electronics",
  "beauty",
  "food",
  "home",
  "health",
  "sports",
  "grocery",
  "jewelry",
  "digital",
  "gifts",
  "books",
] as const;

export type ThemeCategoryId = (typeof THEME_CATEGORY_IDS)[number];

// ─── Design Tokens ───────────────────────────────────────────────────────────

export type ThemeTokens = {
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  background: string;
  foreground: string;
  surface: string;
  surfaceForeground: string;
  card: string;
  cardForeground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  accent: string;
  accentForeground: string;
  heroOverlay: string;
  radius: string;
  shadowSm: string;
  shadowMd: string;
  shadowLg: string;
  glowPrimary: string;
};

// ─── Layout & Structure ───────────────────────────────────────────────────────

export type NavbarVariant = "default" | "centered" | "compact" | "allaia";
export type HeroStyle = "fullscreen" | "split" | "compact" | "minimal";
export type ProductCardStyle = "default" | "minimal" | "bold" | "elegant";
export type CategoryCardStyle = "square" | "circle" | "pill";
export type ButtonStyle = "sharp" | "rounded" | "pill";
export type ImageAspectRatio = "square" | "portrait" | "landscape";
export type AnimationStyle = "none" | "subtle" | "dynamic";
export type GridDensity = "compact" | "default" | "spacious";
/** The store's main appearance; "system" follows the shopper's device. */
export type ColorMode = "light" | "dark" | "system";
export const COLOR_MODES: readonly ColorMode[] = ["light", "dark", "system"];
export const isColorMode = (value: unknown): value is ColorMode => COLOR_MODES.includes(value as ColorMode);

export type ThemeLayout = {
  navbar: NavbarVariant;
  heroStyle: HeroStyle;
  productCardStyle: ProductCardStyle;
  categoryCardStyle: CategoryCardStyle;
  desktopGridCols: 3 | 4 | 5;
  density: GridDensity;
  animations: AnimationStyle;
  buttonStyle: ButtonStyle;
  imageAspectRatio: ImageAspectRatio;
  /** The store's main appearance (Studio → الألوان → المظهر). The merchant's
   *  colors are for this one; the other appearance uses the preset's own
   *  surfaces with the merchant's brand colors. Missing = the preset's. */
  colorMode?: ColorMode;
  /** Shoppers get a light / dark switch. Off = the store always shows
   *  `colorMode`. Missing = the preset's. */
  modeToggle?: boolean;
  /** Casho Medical only: the pharmacy features (prescription and
   *  ask-the-pharmacist WhatsApp hand-offs, the medical care note, clinical
   *  category icons). Off = the same theme for a store that isn't medical.
   *  Missing = on. */
  pharmacy?: boolean;
  /** Casho Arena only: game pages ask for the player's ID (and name) and send
   *  it with the order (lib/orders/account-fields). Off = a store selling codes
   *  or gift cards, where nothing needs to be charged to an account. Missing = on. */
  playerId?: boolean;
  /** Casho Bunn only: coffee sold as beans asks how to grind it (whole bean,
   *  espresso, Turkish, filter…) and sends it with the order as the cart
   *  line's `grind` feature. Off = beans go as they are. Missing = on. */
  grind?: boolean;
  /** Casho Marsam only: a service (a product whose details give a delivery
   *  time, revisions or concepts) asks for the brand name and the idea and
   *  sends them with the order as the cart line's `brandName` / `brief`
   *  features (lib/orders/account-fields). Off = no questions. Missing = on. */
  brief?: boolean;
  /** Casho Farha only: a gift's page offers a card — who it's to, a message and
   *  who it's from — sent with the order as the cart line's `giftTo` /
   *  `giftMessage` / `giftFrom` features (lib/orders/account-fields). Off = no
   *  card. Missing = on. */
  giftNote?: boolean;
  /** Casho Waraq only: a product whose details give an author, a publisher or
   *  an ISBN (lib/products/books.ts) is drawn as a book — a cover with a spine
   *  on its card, the author under its name — and its page gets a card with
   *  the book's facts. Off = every product is a plain product. Missing = on. */
  books?: boolean;
  /** Casho Clothes only: on a phone or once the buy button scrolls away, a bar
   *  stays at the bottom of the product page with the price and «أضف للحقيبة».
   *  Off = no bar (`data-sticky-buy="off"` on the store root). Missing = on. */
  stickyBuy?: boolean;
  /** Casho Clothes only: «فاضل ٣ بس» on cards and the page when the real stock
   *  is 5 or fewer. Off = `data-stock-count="off"` on the store root. Missing = on. */
  stockCount?: boolean;
  /** Casho Warsha only: the shopper's saved model («الموديل بتاعي») in the
   *  header, «يناسبك» on cards and the fit check on the product page, for
   *  products whose details say what they fit (lib/products/fitment). Off =
   *  `data-fit="off"` on the store root. Missing = on. */
  fitCheck?: boolean;
};

// ─── Section Content Types ────────────────────────────────────────────────────
//
// Per-section configurable content.  Merchants edit these in the dashboard;
// they are serialised into ThemeCustomization.sectionContent (JSON).

export type OfferStripContent = {
  /** Scrolling items, e.g. "🚚 توصيل مجاني فوق 500 جنيه" */
  items: string[];
};

export type SocialProofContent = {
  headline?: string;
  stats: Array<{
    icon: string;   // emoji
    value: string;  // "10,000+"
    label: string;  // "عميل سعيد"
  }>;
};

export type BestSellersContent = {
  headline?: string;
  /** Max products to show (default 8) */
  maxProducts?: number;
};

export type WhyChooseUsContent = {
  headline?: string;
  cards: Array<{
    icon: string;        // emoji
    title: string;
    description: string;
  }>;
};

export type TestimonialItem = {
  name: string;
  avatar?: string;
  text: string;
  rating?: number; // 1-5
};

export type TestimonialsContent = {
  headline?: string;
  items: TestimonialItem[];
};

export type AboutBrandContent = {
  headline?: string;
  text?: string;
  image?: string;
  ctaText?: string;
  ctaLink?: string;
};

export type NewsletterContent = {
  headline?: string;
  subheadline?: string;
  placeholder?: string;
  ctaText?: string;
};

export type UrgencyContent = {
  headline?: string;
  /** ISO date string — countdown timer target */
  timerEndDate?: string;
  timerLabel?: string;
  showStockBadge?: boolean;
  showViewersBadge?: boolean;
  minViewers?: number;
  maxViewers?: number;
};

export type CollectionItem = {
  name: string;
  image?: string;
  /** Link to category slug or full URL */
  link?: string;
};

export type CollectionsContent = {
  headline?: string;
  items: CollectionItem[];
};

// ─── Visual Builder Section Types ─────────────────────────────────────────────
// These power the JSON-driven "Hero Banner" and "Rich Text" page sections.

export type HeroBannerSettings = {
  backgroundImage?: string;
  headline?: string;
  subheadline?: string;
  buttonText?: string;
  buttonLink?: string;
  textAlign?: "left" | "center" | "right";
  overlayOpacity?: number;
};

export type RichTextSettings = {
  heading?: string;
  paragraph?: string;
  width?: "narrow" | "normal" | "wide" | "full";
  textAlign?: "left" | "center" | "right";
  backgroundColor?: string;
};

// ─── Home blocks (images and banners the merchant places between sections) ────
//
// As many as the merchant wants, each anywhere on the home page: the block's
// content lives in `sectionContent.blocks[id]` and its place is a
// `block:<id>` entry in `sectionOrder`. Rules in lib/home-blocks/blocks.ts.

export type HomeBlockKind = "image" | "banner";

/** Where a block goes when clicked — the same destinations as a store banner
 *  (lib/banners/banner-link.ts), stored by id so renames don't break it. */
export type HomeBlockLinkType = "NONE" | "PRODUCTS" | "FEATURED" | "CATEGORY" | "PRODUCT" | "SEARCH" | "PAGE" | "WHATSAPP" | "URL";

export type HomeBlockLink = {
  type: HomeBlockLinkType;
  categoryId?: string;
  productId?: string;
  /** Search words, page key, WhatsApp message or URL — by `type`. */
  value?: string;
  newTab?: boolean;
  /** What the Studio shows for the picked product (never read by the store). */
  label?: string;
  thumb?: string;
};

export type HomeBlock = {
  kind: HomeBlockKind;
  /** The image (wide screens, and phones when there's no `mobileImage`). */
  image?: string;
  /** Optional art for phones — e.g. a tall version of a banner with words in it. */
  mobileImage?: string;
  /** Width ÷ height of each image, read when it was picked (no layout jump). */
  ratio?: number;
  mobileRatio?: number;
  /** "image": edge to edge, or inside the page margins. */
  width?: "full" | "contained";
  alt?: string;
  link?: HomeBlockLink;
  /** "banner": words over the photo, drawn by the theme's own banner. */
  headline?: string;
  subheadline?: string;
  buttonText?: string;
  textAlign?: "left" | "center" | "right";
  overlayOpacity?: number;
};

/** A block's place in the home order. */
export type BlockSlot = `block:${string}`;
/** One entry of the home order: a section or a block. */
export type HomeSlot = SectionKey | BlockSlot;

// ─── Page Section (generic JSON-array unit used by the visual builder) ────────

export type PageSectionType = "hero-banner" | "rich-text";

export type SectionSettingsMap = {
  "hero-banner": HeroBannerSettings;
  "rich-text": RichTextSettings;
};

export type PageSection<T extends PageSectionType = PageSectionType> = {
  id: string;
  type: T;
  settings: SectionSettingsMap[T];
};

/** Map of section content; only defined sections are stored */
export type SectionContentMap = {
  offerStrip?: OfferStripContent;
  socialProof?: SocialProofContent;
  bestSellers?: BestSellersContent;
  whyChooseUs?: WhyChooseUsContent;
  testimonials?: TestimonialsContent;
  aboutBrand?: AboutBrandContent;
  newsletter?: NewsletterContent;
  urgency?: UrgencyContent;
  collections?: CollectionsContent;
  // ── Visual Builder sections ───────────────────────────────────────────────
  heroBanner?: HeroBannerSettings;
  richText?: RichTextSettings;
  /** Images and banners placed between sections, by id (see HomeBlock). */
  blocks?: Record<string, HomeBlock>;
};

// ─── Section Visibility ────────────────────────────────────────────────────────
//
// Boolean flags for each page section.
// Stored inside ThemeCustomization.sectionOverrides.

/** All recognised home-page section keys */
export type SectionKey =
  // ── Core (existing) ──────────────────────────────────────────────────────
  | "showHero"
  | "showCategories"
  | "showFeaturedProducts"
  | "showLatestProducts"
  // ── Sales Funnel (new) ───────────────────────────────────────────────────
  | "showOfferStrip"
  | "showSocialProof"
  | "showBestSellers"
  | "showWhyChooseUs"
  | "showTestimonials"
  | "showAboutBrand"
  | "showNewsletter"
  | "showUrgency"
  | "showCollections"
  // ── Visual Builder ────────────────────────────────────────────────────────
  | "showHeroBanner"
  | "showRichText"
  // ── Theme-specific (see `themes` in the Studio's SECTION_META) ───────────
  | "showCalculator"
  | "showShoppingList"
  | "showSpotlight"
  | "showGiftFinder"
  | "showBrewGuide"
  | "showOrigins"
  | "showProcess"
  | "showPackages"
  | "showSizeFinder"
  | "showOccasions"
  | "showSupplyList"
  | "showShopTheLook"
  | "showCategoryTabs"
  | "showFitFinder"
  | "showBrands";

/**
 * Recommended default section order for new stores.
 * Existing stores have their own sectionOrder saved in the DB.
 */
export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  "showHero",
  "showHeroBanner",
  "showOfferStrip",
  "showSocialProof",
  "showBestSellers",
  "showCategories",
  "showFeaturedProducts",
  "showCollections",
  "showWhyChooseUs",
  "showTestimonials",
  "showUrgency",
  "showLatestProducts",
  "showAboutBrand",
  "showRichText",
  "showNewsletter",
  "showCalculator",
  "showShoppingList",
  "showSpotlight",
  "showGiftFinder",
  "showBrewGuide",
  "showOrigins",
  "showProcess",
  "showPackages",
  "showSizeFinder",
  "showOccasions",
  "showSupplyList",
  "showShopTheLook",
  "showCategoryTabs",
  "showFitFinder",
  "showBrands",
];

export type HomePageSections = {
  // ── Core ──────────────────────────────────────────────────────────────────
  showHero: boolean;
  showCategories: boolean;
  showFeaturedProducts: boolean;
  showLatestProducts: boolean;
  // ── Sales Funnel ──────────────────────────────────────────────────────────
  showOfferStrip: boolean;
  showSocialProof: boolean;
  showBestSellers: boolean;
  showWhyChooseUs: boolean;
  showTestimonials: boolean;
  showAboutBrand: boolean;
  showNewsletter: boolean;
  showUrgency: boolean;
  showCollections: boolean;
  // ── Visual Builder ────────────────────────────────────────────────────────
  showHeroBanner: boolean;
  showRichText: boolean;
  // ── Theme-specific ────────────────────────────────────────────────────────
  showCalculator: boolean;
  showShoppingList: boolean;
  showSpotlight: boolean;
  showGiftFinder: boolean;
  showBrewGuide: boolean;
  showOrigins: boolean;
  showProcess: boolean;
  showPackages: boolean;
  showSizeFinder: boolean;
  showOccasions: boolean;
  showSupplyList: boolean;
  showShopTheLook: boolean;
  showCategoryTabs: boolean;
  showFitFinder: boolean;
  showBrands: boolean;
  /** Render order (sections and `block:<id>` slots) — falls back to DEFAULT_SECTION_ORDER */
  sectionOrder?: HomeSlot[];
};

export type ThemeSections = {
  home: HomePageSections;
};

// ─── Full Theme Preset ─────────────────────────────────────────────────────

export type ThemePreset = {
  id: ThemePresetId;
  name: string;
  description: string;
  colorScheme: "light" | "dark";
  /** Business types this theme suits — a theme can belong to several. */
  categories: ThemeCategoryId[];
  tokens: ThemeTokens;
  /** A light preset's dark appearance (over `tokens`). */
  darkTokens?: Partial<ThemeTokens>;
  /** A dark preset's light appearance (over `tokens`). */
  lightTokens?: Partial<ThemeTokens>;
  /** Built around both appearances: opens on the shopper's device setting,
   *  with a light / dark switch (the preset's default `colorMode` / `modeToggle`). */
  adaptive?: boolean;
  /** The accent is a tint of the primary (soft panels, deep links). When the
   *  merchant picks another primary and no accent of their own, the accent and
   *  its text color are derived from their primary, so no preset hue lingers. */
  brandAccent?: boolean;
  /** Made for particular stores (their slugs): listed and selectable only for
   *  them — hidden from every other store's theme pickers and onboarding, and
   *  refused by the theme actions. Missing = open to every store. */
  onlyForStores?: readonly string[];
  layout: ThemeLayout;
  sections: ThemeSections;
};

// ─── Merchant Customization (stored in DB as JSON) ─────────────────────────

export type ThemeCustomization = {
  presetId: ThemePresetId;
  tokenOverrides?: Partial<ThemeTokens>;
  /** The appearance the page colors in `tokenOverrides` (background, text,
   *  cards…) were picked for; the other appearance keeps the preset's.
   *  Missing = the preset's own appearance. */
  surfaceScheme?: "light" | "dark";
  layoutOverrides?: Partial<ThemeLayout>;
  sectionOverrides?: DeepPartial<ThemeSections>;
  /** Per-section configurable content */
  sectionContent?: SectionContentMap;
};

// ─── Resolved Theme ───────────────────────────────────────────────────────

export type ResolvedTheme = {
  id: ThemePresetId;
  /** The appearance `tokens` are for: the store's main one (the preset's own when it follows the device). */
  colorScheme: "light" | "dark";
  tokens: ThemeTokens;
  /** The other appearance, when `colorScheme` is light (applied under `.dark`). */
  darkTokens?: Partial<ThemeTokens>;
  /** The other appearance, when `colorScheme` is dark (applied under `.light`). */
  lightTokens?: Partial<ThemeTokens>;
  /** `colorMode` and `modeToggle` are always set (the preset's when the merchant left them). */
  layout: ThemeLayout & { colorMode: ColorMode; modeToggle: boolean };
  sections: ThemeSections;
  /** Resolved section content (passed to section components) */
  sectionContent: SectionContentMap;
};

// ─── Utility ──────────────────────────────────────────────────────────────

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
