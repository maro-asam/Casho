// ─────────────────────────────────────────────────────────────────────────────
//  Store Theme Registry
//  Source of truth for all built-in theme presets.
//  Each preset = tokens + layout config + section defaults.
// ─────────────────────────────────────────────────────────────────────────────

import { hexToRgb, inkOn, mixHex, readableOn } from "@/lib/theme/contrast";
import type {
  ColorMode,
  ThemePreset,
  ThemePresetId,
  ThemeCustomization,
  ResolvedTheme,
  ThemeTokens,
  ThemeCategoryId,
} from "@/types/store-theme.types";
import { THEME_PRESET_IDS, THEME_CATEGORY_IDS, isColorMode, isThemePresetId } from "@/types/store-theme.types";
import type { StoreNavbarVariant } from "@/constants/store-navbar";
import { tr } from "@/lib/i18n/dashboard";

export { THEME_PRESET_IDS, isThemePresetId };
export type { ThemePresetId, ThemeCategoryId };

// ─── Theme Categories ─────────────────────────────────────────────────────

export const THEME_CATEGORIES: Record<ThemeCategoryId, { label: string; description: string }> = {
  general: { get label() { return tr("متجر عام"); }, get description() { return tr("مناسب لأي نوع من المنتجات"); } },
  fashion: { get label() { return tr("أزياء وإكسسوارات"); }, get description() { return tr("ملابس، شنط، أحذية، ومجوهرات"); } },
  electronics: { get label() { return tr("إلكترونيات وتقنية"); }, get description() { return tr("موبايلات، أجهزة، جيمنج، وإكسسواراتها"); } },
  beauty: { get label() { return tr("تجميل وعطور"); }, get description() { return tr("مستحضرات تجميل، عناية، وعطور"); } },
  food: { get label() { return tr("أكل ومشروبات"); }, get description() { return tr("مطاعم، حلويات، قهوة، ومنتجات غذائية"); } },
  home: { get label() { return tr("منزل وديكور"); }, get description() { return tr("أثاث، ديكور، وأدوات منزلية"); } },
  health: { get label() { return tr("صيدليات وصحة"); }, get description() { return tr("أدوية، فيتامينات، عناية شخصية، ومستلزمات طبية"); } },
  sports: { get label() { return tr("جيم ورياضة"); }, get description() { return tr("مكملات، أدوات جيم، ملابس رياضية، ومعدات"); } },
  grocery: { get label() { return tr("سوبر ماركت وأكشاك"); }, get description() { return tr("سوبر ماركت، بقالة، أكشاك، خضار وفاكهة، ومنتجات يومية"); } },
  jewelry: { get label() { return tr("مجوهرات وإكسسوارات"); }, get description() { return tr("دهب، فضة، إكسسوارات، ساعات، وهدايا"); } },
  digital: { get label() { return tr("ألعاب وشحن رقمي"); }, get description() { return tr("شحن ألعاب، بطاقات رقمية، اشتراكات، وخدمات أونلاين"); } },
  gifts: { get label() { return tr("هدايا ومناسبات"); }, get description() { return tr("بوكسات هدايا، ورد، شوكولاتة، وهدايا المناسبات"); } },
  books: { get label() { return tr("مكتبات وأدوات مكتبية"); }, get description() { return tr("كتب، أدوات مكتبية ومدرسية، ورق، وألوان"); } },
};

export const THEME_CATEGORY_LIST = THEME_CATEGORY_IDS.map((id) => ({ id, ...THEME_CATEGORIES[id] }));

// ─── Backward-Compat Alias ────────────────────────────────────────────────
// Some code still imports StoreThemeId / isStoreThemeId from here.
export type StoreThemeId = ThemePresetId;
export function isStoreThemeId(value: unknown): value is StoreThemeId {
  return isThemePresetId(value);
}

// ─── Default Section Visibility ──────────────────────────────────────────

const DEFAULT_HOME_SECTIONS = {
  // ── Core (always on for new stores) ──────────────────────────────────────
  showHero: true,
  showCategories: true,
  showFeaturedProducts: true,
  showLatestProducts: true,
  // ── Sales Funnel (off by default — merchant enables as needed) ────────────
  showOfferStrip: false,
  showSocialProof: false,
  showBestSellers: false,
  showWhyChooseUs: false,
  showTestimonials: false,
  showAboutBrand: false,
  showNewsletter: false,
  showUrgency: false,
  showCollections: false,
  // ── Visual Builder (off by default — merchant designs as needed) ──────────
  showHeroBanner: false,
  showRichText: false,
  // ── Theme-specific ────────────────────────────────────────────────────────
  showCalculator: false,
  showShoppingList: false,
  showSpotlight: false,
  showGiftFinder: false,
  showBrewGuide: false,
  showOrigins: false,
  showProcess: false,
  showPackages: false,
  showSizeFinder: false,
  showOccasions: false,
  showSupplyList: false,
  showShopTheLook: false,
  showCategoryTabs: false,
  showFitFinder: false,
  showBrands: false,
} as const;

// ─────────────────────────────────────────────────────────────────────────────
//  THEME PRESETS
// ─────────────────────────────────────────────────────────────────────────────

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {

  // ── 1. Default (Classic Light) ──────────────────────────────────────────
  default: {
    id: "default",
    get name() { return tr("كلاسيك"); },
    get description() { return tr("تصميم نظيف واحترافي مناسب لجميع أنواع المتاجر."); },
    colorScheme: "light",
    brandAccent: true,
    categories: ["general", "electronics", "food", "home"],
    tokens: {
      primary: "#2563eb",
      primaryForeground: "#ffffff",
      secondary: "#f3f4f6",
      secondaryForeground: "#0a0d1a",
      background: "#ffffff",
      foreground: "#0a0d1a",
      surface: "#ffffff",
      surfaceForeground: "#0a0d1a",
      card: "#f8fafc",
      cardForeground: "#0a0d1a",
      muted: "#f1f5f9",
      mutedForeground: "#64748b",
      border: "#e2e8f0",
      accent: "#eff6ff",
      accentForeground: "#1e40af",
      heroOverlay:
        "linear-gradient(to left, rgba(0,0,0,.6), rgba(0,0,0,.15))",
      radius: "1rem",
      shadowSm: "0 1px 2px rgba(0,0,0,0.04)",
      shadowMd: "0 4px 12px rgba(0,0,0,0.08)",
      shadowLg: "0 20px 40px rgba(0,0,0,0.12)",
      glowPrimary: "none",
    },
    darkTokens: {
      background: "#0a0d1a",
      foreground: "#e4e7f0",
      surface: "#0f1221",
      surfaceForeground: "#e4e7f0",
      card: "#0f1221",
      cardForeground: "#e4e7f0",
      muted: "#161b2e",
      mutedForeground: "#8892b0",
      border: "#252d47",
      secondary: "#161b2e",
      secondaryForeground: "#e4e7f0",
      accent: "#161b2e",
      accentForeground: "#93c5fd",
      heroOverlay: "linear-gradient(to left, rgba(0,0,0,.8), rgba(0,0,0,.3))",
      shadowSm: "0 1px 2px rgba(0,0,0,0.4)",
      shadowMd: "0 4px 12px rgba(0,0,0,0.5)",
      shadowLg: "0 20px 40px rgba(0,0,0,0.6)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "square",
      modeToggle: true, // shoppers have had a light / dark button here from the start
    },
    sections: { home: { ...DEFAULT_HOME_SECTIONS } },
  },

  // ── 2. Riwaq (editorial · paper, ink & arches) ──────────────────────────
  riwaq: {
    id: "riwaq",
    get name() { return tr("رواق"); },
    get description() { return tr("تصميم تحريري بروح أروقة الأسواق القديمة: ورق دافئ، حبر، وأقواس."); },
    colorScheme: "light",
    brandAccent: true,
    categories: ["fashion", "beauty", "home", "general"],
    tokens: {
      primary: "#a8432a",
      primaryForeground: "#fbf6ee",
      secondary: "#e6dfd2",
      secondaryForeground: "#1d1a16",
      background: "#f2ece1",
      foreground: "#1d1a16",
      surface: "#f8f4ec",
      surfaceForeground: "#1d1a16",
      card: "#eae3d6",
      cardForeground: "#1d1a16",
      muted: "#e6dfd2",
      mutedForeground: "#6a6157",
      border: "#d6ccbb",
      accent: "#efd9cb",
      accentForeground: "#7a2e1b",
      heroOverlay: "linear-gradient(to top, rgba(29,26,22,.7), rgba(29,26,22,0))",
      radius: "0rem",
      shadowSm: "none",
      shadowMd: "0 10px 30px -18px rgba(60,40,20,0.35)",
      shadowLg: "0 24px 60px -30px rgba(60,40,20,0.45)",
      glowPrimary: "none",
    },
    darkTokens: {
      primary: "#d9673f",
      primaryForeground: "#15120f",
      background: "#15120f",
      foreground: "#eee6d7",
      surface: "#1c1814",
      surfaceForeground: "#eee6d7",
      card: "#221d18",
      cardForeground: "#eee6d7",
      muted: "#26201a",
      mutedForeground: "#a99d8c",
      border: "#3a3229",
      secondary: "#26201a",
      secondaryForeground: "#eee6d7",
      accent: "#3a2219",
      accentForeground: "#f0b89f",
      heroOverlay: "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0))",
      shadowMd: "0 10px 30px -18px rgba(0,0,0,0.7)",
      shadowLg: "0 24px 60px -30px rgba(0,0,0,0.8)",
    },
    layout: {
      navbar: "centered",
      heroStyle: "split",
      productCardStyle: "elegant",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "spacious",
      animations: "subtle",
      buttonStyle: "sharp",
      imageAspectRatio: "portrait",
      modeToggle: true, // shoppers have had a light / dark button here from the start
    },
    sections: { home: { ...DEFAULT_HOME_SECTIONS } },
  },

  // ── 3. Mada (premium modular · pine & signal) ───────────────────────────
  mada: {
    id: "mada",
    get name() { return tr("مدى"); },
    get description() { return tr("ثيم متكامل بأقسام مرنة، قائمة كبيرة، سلة جانبية، ونظرة سريعة على المنتجات."); },
    colorScheme: "light",
    categories: ["fashion", "beauty", "electronics", "home", "general"],
    tokens: {
      primary: "#123b30",
      primaryForeground: "#f2f7ec",
      secondary: "#eceee8",
      secondaryForeground: "#121714",
      background: "#f7f7f4",
      foreground: "#121714",
      surface: "#ffffff",
      surfaceForeground: "#121714",
      card: "#ffffff",
      cardForeground: "#121714",
      muted: "#eceee8",
      mutedForeground: "#5b635e",
      border: "#e2e4de",
      accent: "#d5ee6a",
      accentForeground: "#121714",
      heroOverlay: "linear-gradient(to top, rgba(12,17,15,.65), rgba(12,17,15,0) 60%)",
      radius: "1.125rem",
      shadowSm: "0 1px 2px rgba(18,23,20,0.06)",
      shadowMd: "0 12px 32px -16px rgba(18,59,48,0.22)",
      shadowLg: "0 30px 70px -30px rgba(18,59,48,0.35)",
      glowPrimary: "none",
    },
    darkTokens: {
      primary: "#d5ee6a",
      primaryForeground: "#0c110f",
      secondary: "#19211d",
      secondaryForeground: "#eef2ec",
      background: "#0c110f",
      foreground: "#eef2ec",
      surface: "#131a17",
      surfaceForeground: "#eef2ec",
      card: "#131a17",
      cardForeground: "#eef2ec",
      muted: "#19211d",
      mutedForeground: "#9ba59e",
      border: "#26302b",
      accent: "#d5ee6a",
      accentForeground: "#0c110f",
      heroOverlay: "linear-gradient(to top, rgba(0,0,0,.75), rgba(0,0,0,0) 60%)",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 12px 32px -16px rgba(0,0,0,0.7)",
      shadowLg: "0 30px 70px -30px rgba(0,0,0,0.8)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "portrait",
      modeToggle: true, // shoppers have had a light / dark button here from the start
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
      },
    },
  },

  // ── 4. Casho Dune (editorial · fog, ink & umber) ────────────────────────
  dune: {
    id: "dune",
    get name() { return tr("كاشو ديون"); },
    get description() { return tr("ثيم تحريري فاخر: صور كبيرة، عناوين Serif، هيدر شفاف فوق الهيرو، قائمة كبيرة، سلة جانبية، وحركة هادية."); },
    colorScheme: "light",
    categories: ["general", "fashion", "beauty", "home", "electronics", "food"],
    tokens: {
      primary: "#2a2a28",
      primaryForeground: "#fafaf8",
      secondary: "#e5e5e5",
      secondaryForeground: "#2a2a28",
      background: "#f7f7f7",
      foreground: "#2a2a28",
      surface: "#fcfcfc",
      surfaceForeground: "#2a2a28",
      card: "#f0eee9",
      cardForeground: "#2a2a28",
      muted: "#e5e5e5",
      mutedForeground: "#68645d",
      border: "#ccc9c1",
      accent: "#785c43",
      accentForeground: "#f5f3f0",
      heroOverlay: "linear-gradient(to top, rgba(20,20,18,.6), rgba(20,20,18,0) 55%)",
      radius: "0rem",
      shadowSm: "none",
      shadowMd: "0 12px 32px -18px rgba(42,42,40,0.3)",
      shadowLg: "0 24px 60px -28px rgba(42,42,40,0.35)",
      glowPrimary: "none",
    },
    darkTokens: {
      primary: "#ece9e3",
      primaryForeground: "#161513",
      secondary: "#24221f",
      secondaryForeground: "#ece9e3",
      background: "#161513",
      foreground: "#ece9e3",
      surface: "#1d1c1a",
      surfaceForeground: "#ece9e3",
      card: "#22201d",
      cardForeground: "#ece9e3",
      muted: "#2a2825",
      mutedForeground: "#a8a29a",
      border: "#3a3733",
      accent: "#c7b8a1",
      accentForeground: "#161513",
      heroOverlay: "linear-gradient(to top, rgba(0,0,0,.7), rgba(0,0,0,0) 55%)",
      shadowMd: "0 12px 32px -18px rgba(0,0,0,0.7)",
      shadowLg: "0 24px 60px -28px rgba(0,0,0,0.8)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "minimal",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "spacious",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "square",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
      },
    },
  },

  // ── 5. Maximize (large catalog · emerald, grey plates & red deals) ─────────
  maximize: {
    id: "maximize",
    get name() { return tr("ماكسيمايز"); },
    get description() { return tr("ثيم للمتاجر الكبيرة: بحث بالتصنيف، قائمة تصنيفات كبيرة، شبكة عروض، منتجات كثيفة بفلاتر، نظرة سريعة، وسلة جانبية."); },
    colorScheme: "light",
    brandAccent: true,
    categories: ["electronics", "general", "home", "beauty", "fashion"],
    tokens: {
      primary: "#0b7f6f",
      primaryForeground: "#ffffff",
      secondary: "#e7e7e7",
      secondaryForeground: "#393838",
      background: "#ffffff",
      foreground: "#100f0f",
      surface: "#ffffff",
      surfaceForeground: "#100f0f",
      card: "#f4f4f5",
      cardForeground: "#100f0f",
      muted: "#f4f4f5",
      mutedForeground: "#686b73",
      border: "#e7e7ea",
      accent: "#e3f4f1",
      accentForeground: "#075e52",
      heroOverlay: "linear-gradient(to left, rgba(16,15,15,.7), rgba(16,15,15,0) 70%)",
      radius: "0.625rem",
      shadowSm: "0 2px 10px -4px rgba(16,24,40,0.14)",
      shadowMd: "0 10px 30px -14px rgba(16,24,40,0.22)",
      shadowLg: "0 18px 50px -20px rgba(16,24,40,0.28)",
      glowPrimary: "none",
    },
    darkTokens: {
      primary: "#2bbfa8",
      primaryForeground: "#0b1512",
      secondary: "#2a3a4b",
      secondaryForeground: "#ffffff",
      background: "#171a22",
      foreground: "#ffffff",
      surface: "#1d212b",
      surfaceForeground: "#ffffff",
      card: "#232834",
      cardForeground: "#ffffff",
      muted: "#232834",
      mutedForeground: "#a9adb8",
      border: "#2c313d",
      accent: "#12332f",
      accentForeground: "#7fdcc9",
      heroOverlay: "linear-gradient(to left, rgba(0,0,0,.75), rgba(0,0,0,0) 70%)",
      shadowSm: "0 2px 10px -4px rgba(0,0,0,0.6)",
      shadowMd: "0 10px 30px -14px rgba(0,0,0,0.7)",
      shadowLg: "0 18px 50px -20px rgba(0,0,0,0.8)",
    },
    layout: {
      navbar: "default",
      heroStyle: "split",
      productCardStyle: "default",
      categoryCardStyle: "circle", // its category section is round photos
      desktopGridCols: 5,
      density: "compact",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "square",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
      },
    },
  },

  // ── 6. Cello (electronics · Casho blue, navy chrome & yellow search) ────────
  cello: {
    id: "cello",
    get name() { return tr("تشيلو"); },
    get description() { return tr("ثيم إلكترونيات أنيق: سلايدر رئيسي، بحث كبير، قائمة تصنيفات، عروض بعدّاد، كروت منتجات بنظرة سريعة، وفوتر كحلي."); },
    colorScheme: "light",
    brandAccent: true,
    categories: ["electronics", "general", "home", "fashion"],
    tokens: {
      primary: "#1447e6",
      primaryForeground: "#ffffff",
      secondary: "#fdc500",
      secondaryForeground: "#202020",
      background: "#f8f8f8",
      foreground: "#202020",
      surface: "#ffffff",
      surfaceForeground: "#202020",
      card: "#ffffff",
      cardForeground: "#202020",
      muted: "#f1f2f4",
      mutedForeground: "#5d6470",
      border: "#e6e8ec",
      accent: "#e9effd",
      accentForeground: "#0f37b4",
      heroOverlay: "linear-gradient(to left, rgba(0,20,60,.65), rgba(0,20,60,0) 70%)",
      radius: "0.5rem",
      shadowSm: "0 1px 3px rgba(16,24,40,0.08)",
      shadowMd: "0 8px 24px -12px rgba(16,24,40,0.2)",
      shadowLg: "0 18px 50px -20px rgba(16,24,40,0.28)",
      glowPrimary: "none",
    },
    darkTokens: {
      primary: "#4d7bff",
      primaryForeground: "#ffffff",
      secondary: "#fdc500",
      secondaryForeground: "#1a1a1a",
      background: "#0f1420",
      foreground: "#f2f4f8",
      surface: "#161c2b",
      surfaceForeground: "#f2f4f8",
      card: "#161c2b",
      cardForeground: "#f2f4f8",
      muted: "#1c2335",
      mutedForeground: "#a3abbd",
      border: "#263049",
      accent: "#16224a",
      accentForeground: "#a9c0ff",
      heroOverlay: "linear-gradient(to left, rgba(0,0,0,.75), rgba(0,0,0,0) 70%)",
      shadowSm: "0 1px 3px rgba(0,0,0,0.5)",
      shadowMd: "0 8px 24px -12px rgba(0,0,0,0.7)",
      shadowLg: "0 18px 50px -20px rgba(0,0,0,0.8)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 5,
      density: "default",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "square",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
      },
    },
  },

  // ── 7. Casho Medical (pharmacy · clinical teal, mint & white) ──────────────
  medical: {
    id: "medical",
    get name() { return tr("كاشو ميديكال"); },
    get description() { return tr("ثيم طبي احترافي للصيدليات: بحث كبير، أقسام بأيقونات، روشتة على واتساب، اسأل الصيدلي، كروت منتجات واضحة، وسلة جانبية."); },
    colorScheme: "light",
    categories: ["health", "beauty", "general"],
    tokens: {
      primary: "#0a6c74",
      primaryForeground: "#ffffff",
      secondary: "#e3f3f1",
      secondaryForeground: "#0a4a50",
      background: "#f4f8f8",
      foreground: "#0f2a2e",
      surface: "#ffffff",
      surfaceForeground: "#0f2a2e",
      card: "#ffffff",
      cardForeground: "#0f2a2e",
      muted: "#ecf3f3",
      mutedForeground: "#56706f",
      border: "#d9e6e6",
      accent: "#dcf0ed",
      accentForeground: "#07595f",
      heroOverlay: "linear-gradient(to left, rgba(4,34,38,.72), rgba(4,34,38,.08) 70%)",
      radius: "0.875rem",
      shadowSm: "0 1px 2px rgba(10,40,44,0.05)",
      shadowMd: "0 10px 28px -14px rgba(10,40,44,0.22)",
      shadowLg: "0 22px 50px -22px rgba(10,40,44,0.3)",
      glowPrimary: "none",
    },
    darkTokens: {
      primary: "#2ab3aa",
      primaryForeground: "#04201f",
      secondary: "#12302f",
      secondaryForeground: "#bfe8e3",
      background: "#0a1617",
      foreground: "#e5f1f0",
      surface: "#0f1f20",
      surfaceForeground: "#e5f1f0",
      card: "#112324",
      cardForeground: "#e5f1f0",
      muted: "#15292a",
      mutedForeground: "#93aeae",
      border: "#21393a",
      accent: "#12302f",
      accentForeground: "#7fd8cf",
      heroOverlay: "linear-gradient(to left, rgba(0,0,0,.78), rgba(0,0,0,.1) 70%)",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 10px 28px -14px rgba(0,0,0,0.7)",
      shadowLg: "0 22px 50px -22px rgba(0,0,0,0.8)",
    },
    layout: {
      navbar: "compact",
      heroStyle: "split",
      productCardStyle: "default",
      categoryCardStyle: "circle",
      desktopGridCols: 5,
      density: "default",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "square",
      // The Studio's "pharmacy features" switch (Layout panel) turns this off.
      pharmacy: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
      },
    },
  },

  // ── 8. Casho Gym (gyms & supplements, fits any store · iron, chalk & red) ─
  // Dark by default, with a light day (lightTokens). gym.css mixes every surface
  // from background / foreground / primary, so these tokens only seed the look;
  // the Studio repaints all of it.
  gym: {
    id: "gym",
    get name() { return tr("كاشو جيم"); },
    get description() { return tr("ثيم قوي بالأسود والأحمر، معمول للجيم والمكملات وينفع لأي متجر: هيرو ضخم، ترتيب الأكثر مبيعًا، عروض بعدّاد، وحاسبة بروتين بتظهر لمتاجر المكملات بس."); },
    colorScheme: "dark",
    categories: ["sports", "health", "general"],
    tokens: {
      primary: "#e10600",
      primaryForeground: "#ffffff",
      secondary: "#efece6",
      secondaryForeground: "#121214",
      background: "#0b0b0d",
      foreground: "#f5f3ef",
      surface: "#151518",
      surfaceForeground: "#f5f3ef",
      card: "#151518",
      cardForeground: "#f5f3ef",
      muted: "#1c1c20",
      mutedForeground: "#a3a19c",
      border: "#2a2a2f",
      accent: "#2a0d0c",
      accentForeground: "#ff6a5e",
      heroOverlay: "linear-gradient(to left, rgba(0,0,0,.82), rgba(0,0,0,.12) 72%)",
      radius: "0.25rem",
      shadowSm: "0 2px 10px -4px rgba(0,0,0,0.5)",
      shadowMd: "0 12px 30px -14px rgba(0,0,0,0.7)",
      shadowLg: "0 24px 56px -24px rgba(0,0,0,0.75)",
      glowPrimary: "0 22px 50px -24px rgba(225,6,0,0.7)",
    },
    // Chalk day: gym.css mixes every surface from these, so only the page,
    // ink and red tints change (the product plate stays light either way).
    lightTokens: {
      background: "#f6f5f2",
      foreground: "#141416",
      surface: "#ffffff",
      surfaceForeground: "#141416",
      card: "#ffffff",
      cardForeground: "#141416",
      muted: "#ebe9e4",
      mutedForeground: "#5c5b57",
      border: "#dcd9d2",
      accent: "#fde7e5",
      accentForeground: "#b00500",
      shadowSm: "0 2px 10px -4px rgba(0,0,0,0.12)",
      shadowMd: "0 12px 30px -14px rgba(0,0,0,0.18)",
      shadowLg: "0 24px 56px -24px rgba(0,0,0,0.22)",
      glowPrimary: "0 22px 50px -24px rgba(225,6,0,0.45)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "dynamic",
      buttonStyle: "sharp",
      imageAspectRatio: "square",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
        showUrgency: true,
        showCalculator: true,
        sectionOrder: [
          "showHero",
          "showHeroBanner",
          "showOfferStrip",
          "showCategories",
          "showBestSellers",
          "showUrgency",
          "showFeaturedProducts",
          "showCollections",
          "showCalculator",
          "showLatestProducts",
          "showSocialProof",
          "showWhyChooseUs",
          "showTestimonials",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 9. Casho Market (supermarkets & kiosks · Apple's language, in orange) ─
  // Adaptive: market.css mixes every surface from background / foreground, and
  // darkTokens only swap those two plus the tints. See market/DESIGN.md.
  market: {
    id: "market",
    get name() { return tr("كاشو ماركت"); },
    get description() { return tr("ثيم سوبر ماركت وأكشاك بروح Apple: فاتح وغامق، أقسام زي أيقونات الموبايل، زرار + بيتحول لعدّاد على الكارت، شريط سفلي زي التطبيقات، وقايمة مشتريات تتبعت واتساب."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["grocery", "food"],
    tokens: {
      primary: "#f26a00",
      primaryForeground: "#ffffff",
      secondary: "#fff1e4",
      secondaryForeground: "#7a3500",
      background: "#ffffff",
      foreground: "#1d1d1f",
      surface: "#ffffff",
      surfaceForeground: "#1d1d1f",
      card: "#f5f5f7",
      cardForeground: "#1d1d1f",
      muted: "#ededf0",
      mutedForeground: "#6e6e73",
      border: "#e2e2e7",
      accent: "#fff1e4",
      accentForeground: "#a84a00",
      heroOverlay: "linear-gradient(to top, rgba(0,0,0,.78), rgba(0,0,0,.28) 45%, rgba(0,0,0,0) 72%)",
      radius: "1.125rem",
      shadowSm: "0 1px 3px rgba(0,0,0,0.06)",
      shadowMd: "0 8px 24px -8px rgba(0,0,0,0.12)",
      shadowLg: "0 24px 56px -20px rgba(0,0,0,0.18)",
      glowPrimary: "0 12px 28px -12px rgba(242,106,0,0.5)",
    },
    darkTokens: {
      primary: "#ff9230",
      primaryForeground: "#1f1000",
      secondary: "#3a2410",
      secondaryForeground: "#ffd9b5",
      background: "#000000",
      foreground: "#f5f5f7",
      surface: "#1c1c1e",
      surfaceForeground: "#f5f5f7",
      card: "#1c1c1e",
      cardForeground: "#f5f5f7",
      muted: "#2c2c2e",
      mutedForeground: "#a1a1a6",
      border: "#38383a",
      accent: "#3a2410",
      accentForeground: "#ffb067",
      shadowSm: "0 1px 3px rgba(0,0,0,0.5)",
      shadowMd: "0 8px 24px -8px rgba(0,0,0,0.6)",
      shadowLg: "0 24px 56px -20px rgba(0,0,0,0.75)",
      glowPrimary: "0 12px 28px -12px rgba(255,146,48,0.45)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 5,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "square",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
        showUrgency: true,
        showCollections: true,
        showShoppingList: true,
        sectionOrder: [
          "showHero",
          "showCategories",
          "showOfferStrip",
          "showBestSellers",
          "showUrgency",
          "showFeaturedProducts",
          "showShoppingList",
          "showHeroBanner",
          "showCollections",
          "showLatestProducts",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 10. Casho Stage (brands, any field · apple.com's store, light and dark) ─
  // Adaptive like Market: stage.css mixes every surface from background /
  // foreground; the night tiles stay dark in both modes. See stage/DESIGN.md.
  stage: {
    id: "stage",
    get name() { return tr("كاشو ستيدج"); },
    get description() { return tr("ثيم براندات بروح موقع Apple: عناوين ضخمة، بلاطات فاتحة وغامقة، منتج تحت الأضواء بيتحرك مع السكرول، صفحة شراء زي Apple بشريط ثابت، وفاتح وغامق. ينفع لأي مجال."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["general", "fashion", "electronics", "beauty", "home"],
    tokens: {
      primary: "#0071e3",
      primaryForeground: "#ffffff",
      secondary: "#e8f1fc",
      secondaryForeground: "#0b4f9c",
      background: "#ffffff",
      foreground: "#1d1d1f",
      surface: "#ffffff",
      surfaceForeground: "#1d1d1f",
      card: "#f5f5f7",
      cardForeground: "#1d1d1f",
      muted: "#f5f5f7",
      mutedForeground: "#6e6e73",
      border: "#d2d2d7",
      accent: "#f5f5f7",
      accentForeground: "#1d1d1f",
      heroOverlay: "linear-gradient(to bottom, rgba(0,0,0,.66), rgba(0,0,0,.24) 40%, rgba(0,0,0,0) 62%)",
      radius: "1.125rem",
      shadowSm: "0 2px 8px rgba(0,0,0,0.04)",
      shadowMd: "0 4px 18px rgba(0,0,0,0.08)",
      shadowLg: "0 22px 50px -20px rgba(0,0,0,0.25)",
      glowPrimary: "0 12px 28px -12px rgba(0,113,227,0.45)",
    },
    darkTokens: {
      primary: "#0a84ff",
      primaryForeground: "#ffffff",
      secondary: "#0d2a4a",
      secondaryForeground: "#a8d1ff",
      background: "#000000",
      foreground: "#f5f5f7",
      surface: "#1c1c1e",
      surfaceForeground: "#f5f5f7",
      card: "#1c1c1e",
      cardForeground: "#f5f5f7",
      muted: "#1c1c1e",
      mutedForeground: "#a1a1a6",
      border: "#424245",
      accent: "#1c1c1e",
      accentForeground: "#f5f5f7",
      shadowSm: "0 2px 8px rgba(0,0,0,0.5)",
      shadowMd: "0 4px 18px rgba(0,0,0,0.6)",
      shadowLg: "0 22px 50px -20px rgba(0,0,0,0.8)",
      glowPrimary: "0 12px 28px -12px rgba(10,132,255,0.5)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "dynamic",
      buttonStyle: "pill",
      imageAspectRatio: "square",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
        showCollections: true,
        showWhyChooseUs: true,
        showNewsletter: true,
        showSpotlight: true,
        sectionOrder: [
          "showHero",
          "showCategories",
          "showOfferStrip",
          "showFeaturedProducts",
          "showSpotlight",
          "showCollections",
          "showBestSellers",
          "showUrgency",
          "showLatestProducts",
          "showHeroBanner",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 11. Casho Qirat (jewelers & accessories · the jeweler's vitrine) ─────
  // Adaptive like Stage: qirat.css mixes every surface from background /
  // foreground and the gold from accent; velvet bands follow the merchant's
  // primary. See qirat/DESIGN.md.
  qirat: {
    id: "qirat",
    get name() { return tr("كاشو قيراط"); },
    get description() { return tr("ثيم مجوهرات وإكسسوارات فاخر: خط سيريف راقي وتفاصيل دهبي رفيعة، كروت زي علب المجوهرات بلمعة على الصورة، ألوان المعادن على حقيقتها، قايمة أمنيات تتبعت لحد يهاديك، دليل مقاسات الخواتم، ومساعد هدايا. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["jewelry", "fashion", "beauty"],
    tokens: {
      primary: "#1f1a14",
      primaryForeground: "#fbf8f2",
      secondary: "#f4ede1",
      secondaryForeground: "#5b4630",
      background: "#fbf9f5",
      foreground: "#1f1a14",
      surface: "#ffffff",
      surfaceForeground: "#1f1a14",
      card: "#f5f0e8",
      cardForeground: "#1f1a14",
      muted: "#efe8dd",
      mutedForeground: "#6f6457",
      border: "#e6dccd",
      accent: "#b08d57",
      accentForeground: "#1f1a14",
      heroOverlay: "linear-gradient(to top, rgba(18,14,10,.74), rgba(18,14,10,.2) 48%, rgba(18,14,10,0) 72%)",
      radius: "0.375rem",
      shadowSm: "0 1px 2px rgba(31,26,20,0.05)",
      shadowMd: "0 10px 30px -12px rgba(31,26,20,0.14)",
      shadowLg: "0 30px 60px -24px rgba(31,26,20,0.22)",
      glowPrimary: "0 14px 30px -14px rgba(176,141,87,0.55)",
    },
    darkTokens: {
      primary: "#d8bd8a",
      primaryForeground: "#17130e",
      secondary: "#2a2219",
      secondaryForeground: "#ead9bb",
      background: "#100d0a",
      foreground: "#f1eadf",
      surface: "#1a1611",
      surfaceForeground: "#f1eadf",
      card: "#1a1611",
      cardForeground: "#f1eadf",
      muted: "#241e17",
      mutedForeground: "#b3a795",
      border: "#3a3128",
      accent: "#c9a66b",
      accentForeground: "#17130e",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 10px 30px -12px rgba(0,0,0,0.6)",
      shadowLg: "0 30px 60px -24px rgba(0,0,0,0.75)",
      glowPrimary: "0 14px 30px -14px rgba(216,189,138,0.45)",
    },
    layout: {
      navbar: "centered",
      heroStyle: "fullscreen",
      productCardStyle: "elegant",
      categoryCardStyle: "circle",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "sharp",
      imageAspectRatio: "portrait",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
        showCollections: true,
        showGiftFinder: true,
        showWhyChooseUs: true,
        showAboutBrand: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showFeaturedProducts",
          "showCollections",
          "showBestSellers",
          "showGiftFinder",
          "showUrgency",
          "showHeroBanner",
          "showLatestProducts",
          "showWhyChooseUs",
          "showAboutBrand",
          "showSocialProof",
          "showTestimonials",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 12. Casho Arena (game & app top-ups · a top-up app in the browser) ──
  // Dark first like Gym, with a lavender light day (lightTokens + arena.css's
  // `.light` block): every surface is painted from background / primary /
  // secondary (the violet → orchid glow). Game pages ask for the player's ID
  // (layout.playerId). See arena/DESIGN.md.
  arena: {
    id: "arena",
    get name() { return tr("كاشو أرينا"); },
    get description() { return tr("ثيم شحن ألعاب وتطبيقات بروح التطبيق: بنفسجي غامق بتوهج، قايمة جانبية وشريط تابات على الموبايل، كروت ألعاب بسعر «يبدأ من»، وصفحة لعبة تختار فيها الباقة وتكتب معرّف اللاعب وتأكد الطلب على طول. ينفع للشحن والبطاقات الرقمية والاشتراكات."); },
    colorScheme: "dark",
    categories: ["digital", "electronics", "general"],
    tokens: {
      primary: "#a855f7",
      primaryForeground: "#ffffff",
      secondary: "#e879f9",
      secondaryForeground: "#1a0b2e",
      background: "#080512",
      foreground: "#f6f1ff",
      surface: "#0c0719",
      surfaceForeground: "#f6f1ff",
      card: "#150b29",
      cardForeground: "#f6f1ff",
      muted: "#1a1030",
      mutedForeground: "#b7a3d8",
      border: "#2d1b4f",
      accent: "#2a1450",
      accentForeground: "#f0abfc",
      heroOverlay: "linear-gradient(to left, rgba(8,5,18,.15), rgba(8,5,18,.85) 70%)",
      radius: "1.5rem",
      shadowSm: "0 2px 10px -4px rgba(0,0,0,0.6)",
      shadowMd: "0 12px 30px -14px rgba(0,0,0,0.75)",
      shadowLg: "0 24px 56px -24px rgba(0,0,0,0.8)",
      glowPrimary: "0 0 0 1px rgba(168,85,247,0.35), 0 12px 40px -12px rgba(168,85,247,0.65)",
    },
    // Lavender daylight: arena.css's `.light` block turns the white text to ink;
    // the hero and the join band stay a violet night.
    lightTokens: {
      background: "#f7f4fe",
      foreground: "#1a0b2e",
      surface: "#ffffff",
      surfaceForeground: "#1a0b2e",
      card: "#ffffff",
      cardForeground: "#1a0b2e",
      muted: "#efe9fb",
      mutedForeground: "#5d4a80",
      border: "#e3d9f6",
      accent: "#f3e8ff",
      accentForeground: "#7e22ce",
      shadowSm: "0 2px 10px -4px rgba(60,20,120,0.12)",
      shadowMd: "0 12px 30px -14px rgba(60,20,120,0.2)",
      shadowLg: "0 24px 56px -24px rgba(60,20,120,0.24)",
      glowPrimary: "0 0 0 1px rgba(168,85,247,0.25), 0 12px 40px -16px rgba(168,85,247,0.45)",
    },
    layout: {
      navbar: "default",
      heroStyle: "split",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "square",
      // The Studio's "player ID" switch (Layout panel) turns this off.
      playerId: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showLatestProducts: false,
        showWhyChooseUs: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showFeaturedProducts",
          "showUrgency",
          "showBestSellers",
          "showWhyChooseUs",
          "showLatestProducts",
          "showCollections",
          "showHeroBanner",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 13. Casho Bunn (coffee roasters & cafés · the roastery) ─────────────
  // Adaptive like Qirat: bunn.css mixes every surface from background /
  // foreground, the crema from accent; espresso bands follow the primary.
  // Coffee reads the merchant's own product details (origin, roast, notes)
  // and asks how to grind beans (layout.grind). See bunn/DESIGN.md.
  bunn: {
    id: "bunn",
    get name() { return tr("كاشو بُن"); },
    get description() { return tr("ثيم قهوة ومحامص: ورق كرافت وبنّي إسبريسو ولمسة كريما، بطاقة محصول لكل بن (المنشأ والمعالجة والارتفاع والنكهات) من خصائص المنتج، مؤشر درجة التحميص، اختيار الطحنة مع الطلب، دليل تحضير بحاسبة مقادير، وخريطة حزام البن بمناشئ قهوتك. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["food", "home"],
    tokens: {
      primary: "#2b1a12",
      primaryForeground: "#f8f2e9",
      secondary: "#efe4d3",
      secondaryForeground: "#5a3a22",
      background: "#f6f1e8",
      foreground: "#22160f",
      surface: "#fffcf7",
      surfaceForeground: "#22160f",
      card: "#efe6d8",
      cardForeground: "#22160f",
      muted: "#ece2d3",
      mutedForeground: "#6e5c4d",
      border: "#e2d5c2",
      accent: "#c4813e",
      accentForeground: "#22160f",
      heroOverlay: "linear-gradient(to top, rgba(26,16,10,.8), rgba(26,16,10,.28) 52%, rgba(26,16,10,0) 78%)",
      radius: "1rem",
      shadowSm: "0 1px 2px rgba(43,26,18,0.06)",
      shadowMd: "0 12px 30px -14px rgba(43,26,18,0.2)",
      shadowLg: "0 30px 60px -26px rgba(43,26,18,0.3)",
      glowPrimary: "0 14px 30px -14px rgba(196,129,62,0.55)",
    },
    darkTokens: {
      primary: "#e3b17b",
      primaryForeground: "#1a100b",
      secondary: "#2a2018",
      secondaryForeground: "#ecd9bf",
      background: "#14100c",
      foreground: "#f2e9dd",
      surface: "#1c1611",
      surfaceForeground: "#f2e9dd",
      card: "#201812",
      cardForeground: "#f2e9dd",
      muted: "#2a2018",
      mutedForeground: "#b7a48f",
      border: "#3b2e23",
      accent: "#d59c5e",
      accentForeground: "#1a100b",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 12px 30px -14px rgba(0,0,0,0.65)",
      shadowLg: "0 30px 60px -26px rgba(0,0,0,0.8)",
      glowPrimary: "0 14px 30px -14px rgba(227,177,123,0.45)",
    },
    layout: {
      navbar: "default",
      heroStyle: "split",
      productCardStyle: "default",
      categoryCardStyle: "circle",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "square",
      // The Studio's "grind" switch (Layout panel) turns this off.
      grind: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
        showBrewGuide: true,
        showOrigins: true,
        showWhyChooseUs: true,
        showAboutBrand: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showFeaturedProducts",
          "showOrigins",
          "showBestSellers",
          "showBrewGuide",
          "showUrgency",
          "showHeroBanner",
          "showLatestProducts",
          "showCollections",
          "showWhyChooseUs",
          "showAboutBrand",
          "showSocialProof",
          "showTestimonials",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 14. Casho Marsam (designers, studios & digital — and any store) ─────
  // The storefront as a design file: a dotted canvas, rulers, every product
  // a named frame with its price in the dimension badge, the selection box
  // with its handles, collaborators' pointers. Adaptive: marsam.css mixes the
  // surfaces from background / foreground, the selection from accent. Reads
  // delivery / revisions / files from the product's own details and asks
  // services for the brief (layout.brief). See marsam/DESIGN.md.
  marsam: {
    id: "marsam",
    get name() { return tr("كاشو مَرسم"); },
    get description() { return tr("ثيم للمصممين والاستوديوهات والمنتجات الرقمية، وينفع لأي متجر: المتجر كأنه ملف تصميم — كانفاس منقّط ومساطر، كل منتج فريم باسمه وسعره في بادج المقاس، تحديد بمقابض ومؤشرات متعاونين. صفحة المنتج لوحة خصائص فيها مدة التسليم والتعديلات والملفات من خصائص المنتج، والخدمات بتطلب البريف مع الطلب. مقارنة باقات، وخطوات شغل بمسار قلم. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["digital", "general"],
    tokens: {
      primary: "#111113",
      primaryForeground: "#ffffff",
      secondary: "#e7e6e1",
      secondaryForeground: "#111113",
      background: "#f2f1ed",
      foreground: "#111113",
      surface: "#ffffff",
      surfaceForeground: "#111113",
      card: "#ffffff",
      cardForeground: "#111113",
      muted: "#e9e8e3",
      mutedForeground: "#6a6964",
      border: "#dcdad3",
      accent: "#2f5bff",
      accentForeground: "#ffffff",
      heroOverlay: "linear-gradient(to top, rgba(10,10,12,.82), rgba(10,10,12,.3) 55%, rgba(10,10,12,0) 80%)",
      radius: "0.5rem",
      shadowSm: "0 1px 2px rgba(17,17,19,0.06)",
      shadowMd: "0 12px 30px -14px rgba(17,17,19,0.22)",
      shadowLg: "0 30px 60px -26px rgba(17,17,19,0.32)",
      glowPrimary: "0 14px 30px -14px rgba(47,91,255,0.55)",
    },
    darkTokens: {
      primary: "#f4f4f1",
      primaryForeground: "#111113",
      secondary: "#222226",
      secondaryForeground: "#f4f4f1",
      background: "#0f0f11",
      foreground: "#f4f4f1",
      surface: "#18181b",
      surfaceForeground: "#f4f4f1",
      card: "#18181b",
      cardForeground: "#f4f4f1",
      muted: "#1f1f23",
      mutedForeground: "#9d9da3",
      border: "#2c2c31",
      accent: "#5677ff",
      accentForeground: "#ffffff",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 12px 30px -14px rgba(0,0,0,0.7)",
      shadowLg: "0 30px 60px -26px rgba(0,0,0,0.85)",
      glowPrimary: "0 14px 30px -14px rgba(86,119,255,0.5)",
    },
    layout: {
      navbar: "default",
      heroStyle: "split",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "portrait",
      // The Studio's "brief" switch (Layout panel) turns this off.
      brief: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
        showProcess: true,
        showPackages: true,
        showWhyChooseUs: true,
        showTestimonials: true,
        showAboutBrand: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showFeaturedProducts",
          "showPackages",
          "showProcess",
          "showBestSellers",
          "showUrgency",
          "showHeroBanner",
          "showLatestProducts",
          "showCollections",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 15. Casho Hendam (clothing brands · a fashion house's storefront) ───
  // Big lifestyle photography: a clear header over a full-screen campaign
  // with the season's pieces beside it, tall look tiles, split campaigns,
  // tags from real data, swatches from the colors' own names, a size guide
  // and the "اعرف مقاسك" finder (showSizeFinder) for letter and shoe sizes.
  // Adaptive: hendam.css mixes the surfaces from background / foreground and
  // the sale ink from accent. See hendam/DESIGN.md.
  hendam: {
    id: "hendam",
    get name() { return tr("كاشو هِندام"); },
    get description() { return tr("ثيم لبراندات الملابس: صور كبيرة بروح الحملات، هيدر شفاف فوق صورة الموسم وجنبها قطعه، مجموعات بصور طولية، حملتين جنب بعض، تاج الخصم والجديد من بياناتك الحقيقية، ألوان القطعة دواير من أسماء ألوانها، الصورة التانية بتظهر مع الماوس، دليل مقاسات ومساعد «اعرف مقاسك» بالطول والوزن. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["fashion", "sports", "general"],
    tokens: {
      primary: "#26313b",
      primaryForeground: "#ffffff",
      secondary: "#efece7",
      secondaryForeground: "#26313b",
      background: "#ffffff",
      foreground: "#26313b",
      surface: "#ffffff",
      surfaceForeground: "#26313b",
      card: "#f3f2ef",
      cardForeground: "#26313b",
      muted: "#f4f3f0",
      mutedForeground: "#68707a",
      border: "#e4e2dd",
      accent: "#b4553a",
      accentForeground: "#ffffff",
      heroOverlay: "linear-gradient(to top, rgba(16,20,24,.62), rgba(16,20,24,.12) 46%, rgba(16,20,24,0) 70%)",
      radius: "0.25rem",
      shadowSm: "0 1px 2px rgba(38,49,59,0.06)",
      shadowMd: "0 12px 30px -14px rgba(38,49,59,0.2)",
      shadowLg: "0 30px 60px -26px rgba(38,49,59,0.3)",
      glowPrimary: "0 14px 30px -14px rgba(38,49,59,0.45)",
    },
    darkTokens: {
      primary: "#efece7",
      primaryForeground: "#14181c",
      secondary: "#1e2328",
      secondaryForeground: "#efece7",
      background: "#121518",
      foreground: "#efece7",
      surface: "#191d21",
      surfaceForeground: "#efece7",
      card: "#1b1f23",
      cardForeground: "#efece7",
      muted: "#1e2226",
      mutedForeground: "#a0a6ad",
      border: "#2c3237",
      accent: "#e08a6c",
      accentForeground: "#14181c",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 12px 30px -14px rgba(0,0,0,0.7)",
      shadowLg: "0 30px 60px -26px rgba(0,0,0,0.85)",
      glowPrimary: "0 14px 30px -14px rgba(0,0,0,0.6)",
    },
    layout: {
      navbar: "centered",
      heroStyle: "fullscreen",
      productCardStyle: "minimal",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "portrait",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showBestSellers: true,
        showCollections: true,
        showSizeFinder: true,
        showWhyChooseUs: true,
        showTestimonials: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showFeaturedProducts",
          "showCollections",
          "showBestSellers",
          "showUrgency",
          "showHeroBanner",
          "showLatestProducts",
          "showSizeFinder",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showWhyChooseUs",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 16. Casho Farha (gift shops · the gift-wrapping counter) ───────────
  // A gift boutique: warm paper and blush bands, a satin ribbon in the
  // merchant's accent tying the page together (the hero is a wrapped box with
  // a bow), gift-tag price cards, the coming occasions on a real calendar
  // (showOccasions), a gift finder by budget and kind (showGiftFinder), a gift
  // card with every gift (layout.giftNote) and a wishlist to hint with.
  // Adaptive: farha.css mixes the surfaces from background / foreground; the
  // ribbon and the sale ink are the accent. See farha/DESIGN.md.
  farha: {
    id: "farha",
    get name() { return tr("كاشو فَرحة"); },
    get description() { return tr("ثيم لمحلات الهدايا: ورق تغليف وشريطة ستان بلون براندك بتربط الصفحة، الواجهة علبة هدية متغلفة بفيونكة، السعر على تيكيت هدية، المناسبات الجاية بمواعيدها الحقيقية، مساعد يختار الهدية بالميزانية والنوع، كارت إهداء برسالة مع كل هدية، وقايمة أمنيات تتبعت لحد يهاديك. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["gifts", "beauty", "food", "home", "general"],
    tokens: {
      primary: "#3b1426",
      primaryForeground: "#fff7f4",
      secondary: "#f8e4e1",
      secondaryForeground: "#3b1426",
      background: "#fffaf6",
      foreground: "#2e1520",
      surface: "#ffffff",
      surfaceForeground: "#2e1520",
      card: "#fbf0ec",
      cardForeground: "#2e1520",
      muted: "#f8eeea",
      mutedForeground: "#7a6069",
      border: "#efdcd6",
      accent: "#b81f43",
      accentForeground: "#ffffff",
      heroOverlay: "linear-gradient(to top, rgba(46,21,32,.55), rgba(46,21,32,.1) 50%, rgba(46,21,32,0) 72%)",
      radius: "1rem",
      shadowSm: "0 1px 2px rgba(59,20,38,0.06)",
      shadowMd: "0 14px 34px -16px rgba(59,20,38,0.22)",
      shadowLg: "0 34px 70px -30px rgba(59,20,38,0.32)",
      glowPrimary: "0 16px 34px -16px rgba(184,31,67,0.45)",
    },
    darkTokens: {
      primary: "#f7e3e8",
      primaryForeground: "#2a0f1b",
      secondary: "#2b1620",
      secondaryForeground: "#f7e3e8",
      background: "#170c11",
      foreground: "#f7e9ed",
      surface: "#1f1117",
      surfaceForeground: "#f7e9ed",
      card: "#221318",
      cardForeground: "#f7e9ed",
      muted: "#24141b",
      mutedForeground: "#b79ea8",
      border: "#3a2129",
      accent: "#ff5c7c",
      accentForeground: "#2a0f1b",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 14px 34px -16px rgba(0,0,0,0.7)",
      shadowLg: "0 34px 70px -30px rgba(0,0,0,0.85)",
      glowPrimary: "0 16px 34px -16px rgba(255,92,124,0.4)",
    },
    layout: {
      navbar: "default",
      heroStyle: "split",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "square",
      // The Studio's "gift card" switch (Layout panel) turns this off.
      giftNote: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showOccasions: true,
        showGiftFinder: true,
        showBestSellers: true,
        showWhyChooseUs: true,
        showTestimonials: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showOccasions",
          "showFeaturedProducts",
          "showGiftFinder",
          "showBestSellers",
          "showCollections",
          "showUrgency",
          "showHeroBanner",
          "showLatestProducts",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showWhyChooseUs",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
  // ── 17. Casho Nesma (any field · the clear store) ─────────────────────
  // Made for merchants who design their own banners and category art: every
  // banner and category picture is shown whole, exactly as made — never
  // cropped, never written over — with plain titles and a small wave under
  // them, a visible "أضف للسلة" on every card, a sand page, navy ink and a
  // sun-gold wave. No theme-only sections: every switch is a standard one.
  // Adaptive: nesma.css mixes the surfaces from background / foreground; the
  // wave is the accent. See nesma/DESIGN.md.
  nesma: {
    id: "nesma",
    get name() { return tr("كاشو نَسمة"); },
    get description() { return tr("ثيم واضح وبسيط لأي مجال: بانراتك وصور أقسامك بتظهر زي ما صممتها بالظبط من غير قص ولا كلام فوقها، عناوين سهلة بموجة صغيرة تحتها، وزرار «أضف للسلة» ظاهر على كل منتج. رملي وكحلي بلمسة ذهبي، فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["general", "jewelry", "gifts", "fashion", "beauty", "home"],
    tokens: {
      primary: "#1f4568",
      primaryForeground: "#ffffff",
      secondary: "#e8f0f4",
      secondaryForeground: "#1c3550",
      background: "#fbf8f3",
      foreground: "#1c3550",
      surface: "#ffffff",
      surfaceForeground: "#1c3550",
      card: "#f4eee5",
      cardForeground: "#1c3550",
      muted: "#f2ede5",
      mutedForeground: "#5f7086",
      border: "#e6dfd3",
      accent: "#d29a3a",
      accentForeground: "#1c2a3a",
      heroOverlay: "linear-gradient(to top, rgba(28,53,80,.5), rgba(28,53,80,0) 70%)",
      radius: "1.125rem",
      shadowSm: "0 1px 2px rgba(28,53,80,0.06)",
      shadowMd: "0 14px 34px -16px rgba(28,53,80,0.2)",
      shadowLg: "0 34px 70px -30px rgba(28,53,80,0.3)",
      glowPrimary: "0 16px 34px -16px rgba(31,69,104,0.45)",
    },
    darkTokens: {
      primary: "#f2e6cf",
      primaryForeground: "#0e1a27",
      secondary: "#15283a",
      secondaryForeground: "#eef3f7",
      background: "#0e1a27",
      foreground: "#eef3f7",
      surface: "#142233",
      surfaceForeground: "#eef3f7",
      card: "#172738",
      cardForeground: "#eef3f7",
      muted: "#13212f",
      mutedForeground: "#9fb1c2",
      border: "#243649",
      accent: "#e7b45c",
      accentForeground: "#0e1a27",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 14px 34px -16px rgba(0,0,0,0.7)",
      shadowLg: "0 34px 70px -30px rgba(0,0,0,0.85)",
      glowPrimary: "0 16px 34px -16px rgba(231,180,92,0.35)",
    },
    layout: {
      navbar: "default",
      // The poster: each banner whole, exactly as the merchant designed it.
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "square",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showOfferStrip: true,
        showBestSellers: true,
        showUrgency: true,
        showWhyChooseUs: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showFeaturedProducts",
          "showBestSellers",
          "showUrgency",
          "showHeroBanner",
          "showLatestProducts",
          "showCollections",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },

  // ── 18. Casho Mawj (one store: mawj.casho.store) ─────────────────────
  // Made for mawj — accessories and mugs with a sea brand, whose banners,
  // category art and product photos are designed with the words inside. The
  // page is the shore: a sea-foam hero holding each banner whole above layered
  // waves, category postcards, product pictures whole on white shell cards,
  // a deep-sea deals band, a gift card on the product page and a sea-floor
  // footer. Only mawj sees or picks it (`onlyForStores`). See mawj/DESIGN.md.
  mawj: {
    id: "mawj",
    get name() { return tr("كاشو موج"); },
    get description() { return tr("ثيم معمول مخصوص لمتجر موج: البحر والشط بالكحلي والرملي، بانراتك وصور أقسامك ومنتجاتك كاملة زي ما صممتها، أقسام زي الكروت البوستال، عروض على موج البحر، وكارت إهداء مع كل طلب. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    onlyForStores: ["mawj"],
    categories: ["jewelry", "gifts", "home"],
    tokens: {
      primary: "#234a6e",
      primaryForeground: "#ffffff",
      secondary: "#e2eef4",
      secondaryForeground: "#16324d",
      background: "#fdf9f3",
      foreground: "#16324d",
      surface: "#ffffff",
      surfaceForeground: "#16324d",
      card: "#ffffff",
      cardForeground: "#16324d",
      muted: "#f4ece0",
      mutedForeground: "#5d7088",
      border: "#e9e0d3",
      accent: "#4f9bc3",
      accentForeground: "#0d2238",
      heroOverlay: "linear-gradient(to top, rgba(22,50,77,.5), rgba(22,50,77,0) 70%)",
      radius: "1.25rem",
      shadowSm: "0 1px 2px rgba(22,50,77,0.06)",
      shadowMd: "0 16px 36px -18px rgba(22,50,77,0.22)",
      shadowLg: "0 36px 72px -30px rgba(22,50,77,0.32)",
      glowPrimary: "0 16px 34px -16px rgba(35,74,110,0.5)",
    },
    darkTokens: {
      primary: "#f3e5cd",
      primaryForeground: "#0b1a29",
      secondary: "#11263a",
      secondaryForeground: "#edf3f8",
      background: "#0a1725",
      foreground: "#edf3f8",
      surface: "#102133",
      surfaceForeground: "#edf3f8",
      card: "#102133",
      cardForeground: "#edf3f8",
      muted: "#0f1f30",
      mutedForeground: "#9db2c6",
      border: "#21374d",
      accent: "#7cc4e4",
      accentForeground: "#0a1725",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 16px 36px -18px rgba(0,0,0,0.7)",
      shadowLg: "0 36px 72px -30px rgba(0,0,0,0.85)",
      glowPrimary: "0 16px 34px -16px rgba(124,196,228,0.35)",
    },
    layout: {
      navbar: "default",
      // The shore: each banner whole above the waves, exactly as designed.
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "square",
      // The gift card is opt-in here: the merchant turns it on in the Studio.
      giftNote: false,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showOfferStrip: true,
        showBestSellers: true,
        showUrgency: true,
        showWhyChooseUs: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showOfferStrip",
          "showCategories",
          "showFeaturedProducts",
          "showUrgency",
          "showLatestProducts",
          "showBestSellers",
          "showHeroBanner",
          "showCollections",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },

  // ── 19. Casho Beit (furniture · the showroom) ──────────────────────────
  // Furniture and home stores as a showroom: the hero is a whole room on the
  // full screen with the room's pieces as price tags to shop, categories are
  // rooms (living, bedroom, dining…) in a bento of tall photos, and the
  // product page has a spec card — width, depth, height, material and
  // warranty read from the product's own details (beit/lib/specs.ts).
  // Linen, espresso and a walnut accent; Noto Naskh headings. Adaptive.
  // See beit/DESIGN.md.
  beit: {
    id: "beit",
    get name() { return tr("كاشو بيت"); },
    get description() { return tr("ثيم لمحلات ومعارض الأثاث: الواجهة أوضة كاملة على الشاشة وقطعها عليها بأسعارها، الأقسام أوض (ليفينج، نوم، سفرة…) بصور كبيرة، وفي صفحة المنتج كارت مقاسات وخامة وضمان بيتقري من تفاصيل المنتج. كتان وخشب جوز، فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["home", "general"],
    tokens: {
      primary: "#2a1f17",
      primaryForeground: "#f6efe4",
      secondary: "#ebe1d2",
      secondaryForeground: "#2a1f17",
      background: "#f5efe6",
      foreground: "#2a1f17",
      surface: "#fbf8f3",
      surfaceForeground: "#2a1f17",
      card: "#efe7db",
      cardForeground: "#2a1f17",
      muted: "#ede5d9",
      mutedForeground: "#6e5f50",
      border: "#ddd2c2",
      accent: "#a0683a",
      accentForeground: "#fbf6ee",
      heroOverlay: "linear-gradient(to top, rgba(26,19,13,.62), rgba(26,19,13,0) 62%)",
      radius: "0.375rem",
      shadowSm: "0 1px 2px rgba(42,31,23,0.07)",
      shadowMd: "0 14px 34px -16px rgba(42,31,23,0.22)",
      shadowLg: "0 34px 70px -30px rgba(42,31,23,0.32)",
      glowPrimary: "0 16px 34px -16px rgba(42,31,23,0.45)",
    },
    darkTokens: {
      primary: "#e3c79a",
      primaryForeground: "#18120d",
      secondary: "#241b14",
      secondaryForeground: "#f1e9dc",
      background: "#18120d",
      foreground: "#f1e9dc",
      surface: "#201811",
      surfaceForeground: "#f1e9dc",
      card: "#231a13",
      cardForeground: "#f1e9dc",
      muted: "#1f1711",
      mutedForeground: "#b3a491",
      border: "#3a2d22",
      accent: "#c9935f",
      accentForeground: "#18120d",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 14px 34px -16px rgba(0,0,0,0.7)",
      shadowLg: "0 34px 70px -30px rgba(0,0,0,0.85)",
      glowPrimary: "0 16px 34px -16px rgba(227,199,154,0.3)",
    },
    layout: {
      navbar: "default",
      // The showroom: a whole room on the full screen.
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "spacious",
      animations: "subtle",
      buttonStyle: "sharp",
      imageAspectRatio: "landscape",
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showOfferStrip: true,
        showBestSellers: true,
        showWhyChooseUs: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showCategories",
          "showOfferStrip",
          "showFeaturedProducts",
          "showHeroBanner",
          "showBestSellers",
          "showLatestProducts",
          "showCollections",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showUrgency",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },

  // ── 20. Casho Waraq (stationery & bookshops · the desk) ────────────────
  // Stationery shops, bookshops and school suppliers as the desk itself: the
  // hero is an open spiral notebook (the banner taped on one page, its words
  // on the ruled one), categories are sticky notes, cards are index cards and
  // titles get a highlighter stroke. Copy stays neutral, so it fits any store.
  // Optional extras: books drawn as books with a facts card (layout.books, read
  // from the product's own details — lib/products/books.ts) and the
  // «جهّز طلبك» ready list (showSupplyList). Adaptive. See waraq/DESIGN.md.
  waraq: {
    id: "waraq",
    get name() { return tr("كاشو ورق"); },
    get description() { return tr("ثيم للمكتبات ومحلات الأدوات المكتبية، وينفع لأي مجال: الواجهة كشكول مفتوح بسلك وبانرك متلزّق على صفحته، الأقسام ورق ملاحظات ملوّن، الكروت كروت مسطّرة، والعناوين عليها خط هايلايتر. واختياري: الكتب تظهر بغلاف وكارت بياناتها، وقايمة «جهّز طلبك» تضيف من كل قسم حاجة بضغطة. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["books", "general", "digital"],
    tokens: {
      primary: "#23367a",
      primaryForeground: "#fbf8f1",
      secondary: "#f1ead9",
      secondaryForeground: "#1b2540",
      background: "#fbf8f1",
      foreground: "#1b2540",
      surface: "#ffffff",
      surfaceForeground: "#1b2540",
      card: "#fffdf8",
      cardForeground: "#1b2540",
      muted: "#f2ede1",
      mutedForeground: "#5d6275",
      border: "#e3dccb",
      accent: "#d9412b",
      accentForeground: "#ffffff",
      heroOverlay: "linear-gradient(to top, rgba(27,37,64,.55), rgba(27,37,64,0) 60%)",
      radius: "0.5rem",
      shadowSm: "0 1px 2px rgba(27,37,64,0.08)",
      shadowMd: "0 12px 28px -14px rgba(27,37,64,0.25)",
      shadowLg: "0 28px 60px -28px rgba(27,37,64,0.35)",
      glowPrimary: "0 14px 30px -14px rgba(35,54,122,0.45)",
    },
    darkTokens: {
      primary: "#f2cf5b",
      primaryForeground: "#121722",
      secondary: "#1b2130",
      secondaryForeground: "#ece6d6",
      background: "#121722",
      foreground: "#ece6d6",
      surface: "#181e2b",
      surfaceForeground: "#ece6d6",
      card: "#1a2030",
      cardForeground: "#ece6d6",
      muted: "#191f2c",
      mutedForeground: "#a7a596",
      border: "#2c3446",
      accent: "#ff7a5c",
      accentForeground: "#121722",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 12px 28px -14px rgba(0,0,0,0.7)",
      shadowLg: "0 28px 60px -28px rgba(0,0,0,0.85)",
      glowPrimary: "0 14px 30px -14px rgba(242,207,91,0.3)",
    },
    layout: {
      navbar: "default",
      // The open notebook.
      heroStyle: "fullscreen",
      productCardStyle: "default",
      // Sticky notes.
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "square",
      books: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showOfferStrip: true,
        showBestSellers: true,
        showWhyChooseUs: true,
        showNewsletter: true,
        showSupplyList: true,
        sectionOrder: [
          "showHero",
          "showCategories",
          "showOfferStrip",
          "showFeaturedProducts",
          "showSupplyList",
          "showBestSellers",
          "showHeroBanner",
          "showLatestProducts",
          "showCollections",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showUrgency",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },

  // ── 21. Casho Clothes (clothing stores · a busy modern shop) ──────────────
  // Every tool a clothing store sells with, in one theme: a black marquee
  // over a clear header (hides on the way down) with a collections panel, a
  // full-screen slideshow with progress bars and a slide counter, round
  // story-style categories, rounded photo cards with the second photo on
  // hover, the real discount, «فاضل N بس» and the sizes to add from the card,
  // tabs per category (showCategoryTabs), «اشتري اللوك» (showShopTheLook), the
  // size guide and «اعرف مقاسك», a sticky buy bar (layout.stickyBuy) and a
  // delivery date on the product page. Adaptive. See clothes/DESIGN.md.
  clothes: {
    id: "clothes",
    get name() { return tr("كاشو كلوز"); },
    get description() { return tr("ثيم لمحلات الملابس فيه كل أدوات البيع: شريط إعلانات بيتحرك، سلايدشو كامل الشاشة بعدّاد، الأقسام دواير زي الستوري، الكارت بيوري الصورة التانية ونسبة الخصم و«فاضل كام قطعة» والعميل يختار مقاسه ويضيف من الكارت، تابات للأقسام، «اشتري اللوك»، دليل مقاسات، زرار شراء ثابت تحت وميعاد وصول الطلب. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["fashion", "sports", "general"],
    tokens: {
      primary: "#111111",
      primaryForeground: "#ffffff",
      secondary: "#f3f3f1",
      secondaryForeground: "#111111",
      background: "#ffffff",
      foreground: "#111111",
      surface: "#ffffff",
      surfaceForeground: "#111111",
      card: "#f3f3f1",
      cardForeground: "#111111",
      muted: "#f4f4f2",
      mutedForeground: "#6b6b6b",
      border: "#e6e6e3",
      accent: "#ff4d2e",
      accentForeground: "#ffffff",
      heroOverlay: "linear-gradient(to top, rgba(0,0,0,.66), rgba(0,0,0,.14) 48%, rgba(0,0,0,0) 72%)",
      radius: "1rem",
      shadowSm: "0 1px 2px rgba(0,0,0,0.06)",
      shadowMd: "0 14px 32px -16px rgba(0,0,0,0.22)",
      shadowLg: "0 30px 60px -26px rgba(0,0,0,0.3)",
      glowPrimary: "0 14px 30px -14px rgba(255,77,46,0.45)",
    },
    darkTokens: {
      primary: "#f5f5f3",
      primaryForeground: "#0d0d0d",
      secondary: "#1b1b1b",
      secondaryForeground: "#f5f5f3",
      background: "#0d0d0d",
      foreground: "#f5f5f3",
      surface: "#161616",
      surfaceForeground: "#f5f5f3",
      card: "#181818",
      cardForeground: "#f5f5f3",
      muted: "#1a1a1a",
      mutedForeground: "#a3a3a3",
      border: "#2a2a2a",
      accent: "#ff6a4d",
      accentForeground: "#0d0d0d",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 14px 32px -16px rgba(0,0,0,0.7)",
      shadowLg: "0 30px 60px -26px rgba(0,0,0,0.85)",
      glowPrimary: "0 14px 30px -14px rgba(255,106,77,0.35)",
    },
    layout: {
      navbar: "default",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      // Story circles.
      categoryCardStyle: "circle",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "pill",
      imageAspectRatio: "portrait",
      stickyBuy: true,
      stockCount: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showOfferStrip: true,
        showBestSellers: true,
        showCollections: true,
        showCategoryTabs: true,
        showShopTheLook: true,
        showSizeFinder: true,
        showUrgency: true,
        showWhyChooseUs: true,
        showTestimonials: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showCategories",
          "showOfferStrip",
          "showLatestProducts",
          "showCollections",
          "showCategoryTabs",
          "showShopTheLook",
          "showUrgency",
          "showBestSellers",
          "showFeaturedProducts",
          "showHeroBanner",
          "showSizeFinder",
          "showSocialProof",
          "showTestimonials",
          "showWhyChooseUs",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },

  // ── 22. Casho Warsha (parts stores · the workshop) ────────────────────────
  // Auto parts, and anything bought by what it fits (phone parts, printers,
  // appliances) — the copy names no field, and the fitment pieces only show
  // for products whose details say what they fit (lib/products/fitment): a
  // stamped finder plate (showFitFinder: make → model → year), the shopper's
  // saved model in the header, «يناسبك» on cards and the fit check with its
  // table on the product page. A search bar that reads part numbers, a wall of
  // brands (showBrands), data-sheet cards and specs. Adaptive. See
  // warsha/DESIGN.md.
  warsha: {
    id: "warsha",
    get name() { return tr("كاشو ورشة"); },
    get description() { return tr("ثيم لقطع الغيار وأي حاجة بتتشترى حسب الموديل: العميل يختار الماركة والموديل والسنة ويشوف اللي يناسبه بس، والمتجر يفتكر موديله ويقوله «يناسبك» على الكارت وفي صفحة المنتج. بحث برقم القطعة، حيطة ماركات، وكارت مواصفات زي الكتالوج. والمنتجات اللي ملهاش موديل بتظهر عادي، فينفع لأي متجر. فاتح وغامق."); },
    colorScheme: "light",
    adaptive: true,
    categories: ["electronics", "home", "general"],
    tokens: {
      primary: "#171b1f",
      primaryForeground: "#ffffff",
      secondary: "#e9ebe8",
      secondaryForeground: "#171b1f",
      background: "#f4f5f3",
      foreground: "#171b1f",
      surface: "#ffffff",
      surfaceForeground: "#171b1f",
      card: "#ffffff",
      cardForeground: "#171b1f",
      muted: "#eaecea",
      mutedForeground: "#5d656b",
      border: "#d9dcd8",
      accent: "#ffb000",
      accentForeground: "#171b1f",
      heroOverlay: "linear-gradient(to top, rgba(12,14,16,.82), rgba(12,14,16,.25) 55%, rgba(12,14,16,.1))",
      radius: "0.375rem",
      shadowSm: "0 1px 2px rgba(23,27,31,0.07)",
      shadowMd: "0 12px 28px -16px rgba(23,27,31,0.28)",
      shadowLg: "0 28px 56px -28px rgba(23,27,31,0.4)",
      glowPrimary: "0 14px 30px -14px rgba(255,176,0,0.45)",
    },
    darkTokens: {
      primary: "#f1f3f0",
      primaryForeground: "#101315",
      secondary: "#1d2226",
      secondaryForeground: "#eceeeb",
      background: "#101315",
      foreground: "#eceeeb",
      surface: "#171b1e",
      surfaceForeground: "#eceeeb",
      card: "#171b1e",
      cardForeground: "#eceeeb",
      muted: "#1c2124",
      mutedForeground: "#9aa3a8",
      border: "#2b3236",
      accent: "#ffb000",
      accentForeground: "#101315",
      shadowSm: "0 1px 2px rgba(0,0,0,0.5)",
      shadowMd: "0 12px 28px -16px rgba(0,0,0,0.75)",
      shadowLg: "0 28px 56px -28px rgba(0,0,0,0.9)",
      glowPrimary: "0 14px 30px -14px rgba(255,176,0,0.35)",
    },
    layout: {
      // The mark, a wide search field and the icons, over a rail of sections.
      navbar: "compact",
      heroStyle: "fullscreen",
      productCardStyle: "default",
      categoryCardStyle: "square",
      desktopGridCols: 4,
      density: "default",
      animations: "subtle",
      buttonStyle: "rounded",
      imageAspectRatio: "square",
      stickyBuy: true,
      stockCount: true,
      fitCheck: true,
    },
    sections: {
      home: {
        ...DEFAULT_HOME_SECTIONS,
        showFitFinder: true,
        showBrands: true,
        showBestSellers: true,
        showUrgency: true,
        showWhyChooseUs: true,
        showTestimonials: true,
        showNewsletter: true,
        sectionOrder: [
          "showHero",
          "showFitFinder",
          "showCategories",
          "showFeaturedProducts",
          "showBrands",
          "showUrgency",
          "showBestSellers",
          "showHeroBanner",
          "showLatestProducts",
          "showCollections",
          "showWhyChooseUs",
          "showSocialProof",
          "showTestimonials",
          "showOfferStrip",
          "showAboutBrand",
          "showRichText",
          "showNewsletter",
        ],
      },
    },
  },
};

// ─── Backward-Compat: Legacy StoreTheme shape ─────────────────────────────
// Pages that import STORE_THEMES still work unchanged.

export type StoreTheme = {
  id: ThemePresetId;
  name: string;
  description: string;
  categories: ThemeCategoryId[];
  navbarVariant: StoreNavbarVariant;
  tokens: {
    primaryColor: string;
    secondaryColor: string;
    foreground: string;
    mutedForeground: string;
    background: string;
    surface: string;
    card: string;
    muted: string;
    border: string;
    radius: string;
    heroOverlay: string;
  };
};

function presetToLegacy(p: ThemePreset): StoreTheme {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    categories: p.categories,
    navbarVariant: p.layout.navbar as StoreNavbarVariant,
    tokens: {
      primaryColor: p.tokens.primary,
      secondaryColor: p.tokens.secondary,
      foreground: p.tokens.foreground,
      mutedForeground: p.tokens.mutedForeground,
      background: p.tokens.background,
      surface: p.tokens.surface,
      card: p.tokens.card,
      muted: p.tokens.muted,
      border: p.tokens.border,
      radius: p.tokens.radius,
      heroOverlay: p.tokens.heroOverlay,
    },
  };
}

export const STORE_THEMES: Record<StoreThemeId, StoreTheme> = Object.fromEntries(
  Object.entries(THEME_PRESETS).map(([id, preset]) => [id, presetToLegacy(preset)])
) as Record<StoreThemeId, StoreTheme>;

// ─── Resolver ─────────────────────────────────────────────────────────────

export function getThemePreset(id?: string | null): ThemePreset {
  if (id && isThemePresetId(id)) return THEME_PRESETS[id];
  return THEME_PRESETS.default;
}

/** Whether a store may see and pick a preset: every preset is open to every
 *  store, except one made for particular stores (`onlyForStores`) — open only
 *  to them, and always listed for the store already using it. */
export function isPresetOpenTo(id: string, storeSlug?: string | null, activeId?: string | null): boolean {
  if (!isThemePresetId(id)) return false;
  const only = THEME_PRESETS[id].onlyForStores;
  return !only || id === activeId || (!!storeSlug && only.includes(storeSlug));
}

/** The themes a store's pickers list (see `isPresetOpenTo`). With no store
 *  (onboarding, a new store), only the themes open to every store. */
export function themesOpenTo(storeSlug?: string | null, activeId?: string | null): StoreTheme[] {
  return Object.values(STORE_THEMES).filter((t) => isPresetOpenTo(t.id, storeSlug, activeId));
}

/** Legacy helper — still works everywhere */
export function getStoreTheme(themeId?: string | null): StoreTheme {
  return presetToLegacy(getThemePreset(themeId));
}

/** Build a ResolvedTheme from a preset id + optional merchant customization JSON */
/**
 * When the merchant swaps primary/secondary, the preset's text colors may no
 * longer be readable on them (e.g. white on yellow). Pick a readable one —
 * unless the merchant set the foreground explicitly.
 */
/** Page colors (vs brand colors): the merchant's apply to one appearance only — see `surfaceScheme`. */
export const SURFACE_TOKENS = ["background", "foreground", "surface", "surfaceForeground", "card", "cardForeground", "muted", "mutedForeground", "border"] as const;

function withReadableForegrounds(
  tokens: ThemeTokens,
  presetTokens: ThemeTokens,
  explicit?: Partial<ThemeTokens>,
): ThemeTokens {
  const next = { ...tokens };
  if (tokens.primary !== presetTokens.primary && !explicit?.primaryForeground && hexToRgb(tokens.primary)) {
    next.primaryForeground = readableOn(tokens.primary);
  }
  if (tokens.secondary !== presetTokens.secondary && !explicit?.secondaryForeground && hexToRgb(tokens.secondary)) {
    next.secondaryForeground = readableOn(tokens.secondary);
  }
  return next;
}

/**
 * `brandAccent` presets: once the merchant's primary replaces the preset's,
 * re-derive the accent tint and its text color from it (unless they picked an
 * accent themselves), so no preset hue is left next to their brand.
 */
function withBrandAccent<T extends Partial<ThemeTokens>>(tokens: T, background: string | undefined): T {
  const { primary } = tokens;
  if (!primary || !background || !hexToRgb(primary) || !hexToRgb(background)) return tokens;
  const dark = readableOn(background) === "#ffffff";
  const accent = mixHex(primary, background, dark ? 0.24 : 0.12);
  const accentForeground = inkOn(primary, accent ?? background);
  return accent && accentForeground ? { ...tokens, accent, accentForeground } : tokens;
}

type Scheme = "light" | "dark";

/** The preset's complete tokens for one appearance — null when it isn't built for that one. */
export function presetTokensFor(preset: ThemePreset, scheme: Scheme): ThemeTokens | null {
  if (scheme === preset.colorScheme) return preset.tokens;
  const other = preset.colorScheme === "light" ? preset.darkTokens : preset.lightTokens;
  return other ? { ...preset.tokens, ...other } : null;
}

/** The preset's own appearance settings: adaptive presets follow the device with a switch. */
export function presetAppearance(preset: ThemePreset): { colorMode: ColorMode; modeToggle: boolean } {
  return {
    colorMode: preset.layout.colorMode ?? (preset.adaptive ? "system" : preset.colorScheme),
    modeToggle: preset.layout.modeToggle ?? !!preset.adaptive,
  };
}

/**
 * The merchant's color edits merged into their theme config. Page colors are
 * kept for one appearance (`surfaceScheme`): editing them while the store's
 * main appearance is the other one starts that appearance's page colors fresh.
 */
export function mergeTokenOverrides(
  config: ThemeCustomization,
  edits: Partial<ThemeTokens>,
  mainScheme: Scheme,
): ThemeCustomization {
  const preset = getThemePreset(config.presetId);
  const touchesSurface = SURFACE_TOKENS.some((key) => key in edits);
  const current = config.surfaceScheme ?? preset.colorScheme;
  const tokenOverrides = { ...(config.tokenOverrides ?? {}) };
  if (touchesSurface && current !== mainScheme) for (const key of SURFACE_TOKENS) delete tokenOverrides[key];
  return {
    ...config,
    tokenOverrides: { ...tokenOverrides, ...edits },
    ...(touchesSurface ? { surfaceScheme: mainScheme } : {}),
  };
}

export function resolveStoreTheme(
  presetId: string | null | undefined,
  customization: ThemeCustomization | null | undefined,
  primaryColorOverride?: string | null,
  secondaryColorOverride?: string | null,
): ResolvedTheme {
  const preset = getThemePreset(presetId);
  const merged = { ...preset.layout, ...(customization?.layoutOverrides ?? {}) };

  // Appearance. A preset built for one appearance only always shows that one.
  const native = preset.colorScheme;
  const otherScheme: Scheme = native === "light" ? "dark" : "light";
  const bothModes = !!presetTokensFor(preset, otherScheme);
  const own = presetAppearance(preset);
  const colorMode: ColorMode = !bothModes ? native : isColorMode(merged.colorMode) ? merged.colorMode : own.colorMode;
  const modeToggle = bothModes && (typeof merged.modeToggle === "boolean" ? merged.modeToggle : own.modeToggle);
  const layout = { ...merged, colorMode, modeToggle };

  // `tokens` are the main appearance's (the preset's own when it follows the
  // device). The merchant's brand colors apply to both appearances; their page
  // colors only to the one they were picked in, so a light background never
  // lands in dark mode.
  const scheme: Scheme = colorMode === "system" ? native : colorMode;
  const altScheme: Scheme = scheme === "light" ? "dark" : "light";
  const surfaceScheme: Scheme = customization?.surfaceScheme ?? native;
  const overrides = customization?.tokenOverrides ?? {};
  const brandOverrides = { ...overrides };
  for (const key of SURFACE_TOKENS) delete brandOverrides[key];
  const legacy = {
    ...(primaryColorOverride ? { primary: primaryColorOverride } : {}),
    ...(secondaryColorOverride ? { secondary: secondaryColorOverride } : {}),
  };
  const merchantPrimary = overrides.primary ?? legacy.primary;
  const deriveAccent =
    !!preset.brandAccent && !!merchantPrimary && merchantPrimary !== preset.tokens.primary && !overrides.accent;

  const build = (base: ThemeTokens, mine: Partial<ThemeTokens>) => {
    const tokens = withReadableForegrounds({ ...base, ...legacy, ...mine }, base, overrides);
    return deriveAccent ? withBrandAccent(tokens, tokens.background) : tokens;
  };
  const mine = (target: Scheme) => (target === surfaceScheme ? overrides : brandOverrides);
  const tokens = build(presetTokensFor(preset, scheme)!, mine(scheme));
  const altBase = presetTokensFor(preset, altScheme);
  const altTokens = altBase ? build(altBase, mine(altScheme)) : undefined;

  const sections = {
    home: {
      ...preset.sections.home,
      ...(customization?.sectionOverrides?.home ?? {}),
    },
  };

  return {
    id: preset.id,
    colorScheme: scheme,
    tokens,
    darkTokens: altScheme === "dark" ? altTokens : undefined,
    lightTokens: altScheme === "light" ? altTokens : undefined,
    layout,
    sections,
    sectionContent: customization?.sectionContent ?? {},
  };
}
