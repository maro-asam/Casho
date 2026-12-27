// ─────────────────────────────────────────────────────────────────────────────
//  Storefront theme contract
//
//  Route files under app/store/[slug] load data and pass these plain
//  view-models to the active theme (see ./index.ts). A theme owns every pixel
//  of the storefront but never queries the database or mutates data itself —
//  it calls the existing store actions for that.
// ─────────────────────────────────────────────────────────────────────────────

import type { ComponentType } from "react";
import type { BannerLink } from "@/lib/banners/banner-link";
import type { TrackedOrder } from "@/lib/orders/tracking";
import type { PolicyBlock, PolicyType } from "@/lib/store-policies";
import type { StorePause } from "@/lib/store/pause";
import type { ProductAttribute } from "@/lib/products/attributes";
import type { FitFacet } from "@/lib/products/fitment";
import type { ProductsQuery } from "@/lib/products-query";
import type { StoreNavbarVariant } from "@/constants/store-navbar";
import type {
  HomePageSections,
  SectionContentMap,
  ThemeLayout,
} from "@/types/store-theme.types";

/** Closed page props — `pause` is set when the merchant paused the store. */
export type StoreClosedProps = { storeSlug?: string; pause?: StorePause | null };

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  isFeatured: boolean;
  stock: number;
  /** Has sizes/colors — must be chosen on the product page before adding. */
  hasOptions: boolean;
  categoryName: string | null;
  rating: { average: number; count: number } | null;
  /** Second gallery image (for hover swaps), if the product has one. */
  hoverImage: string | null;
  sizes: string[];
  colors: string[];
  brand: string | null;
  /** Added in the last 30 days. */
  isNew: boolean;
  /** The merchant's own "key: value" details (product form → خصائص مخصصة). */
  attributes: ProductAttribute[];
  /** A file or link handed over on the order page once paid — no shipping, never runs out. */
  isDigital: boolean;
};

export type { ProductAttribute };

export type CategoryLink = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  productCount: number;
  /** Cheapest active product in it (store currency, whole units) — "From X". */
  fromPrice?: number | null;
};

export type StoreContact = {
  email: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
};

/** Store chrome shared by the header and footer. */
export type StoreShell = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  logoRadius: number;
  logoSize: number;
  showStoreName: boolean;
  announcementText: string | null;
  description: string | null;
  contact: StoreContact;
  categories: CategoryLink[];
  navbarVariant: StoreNavbarVariant;
  showPoweredByCasho: boolean;
  dir: "rtl" | "ltr";
  /** Newest active banner — for promo slots in menus. */
  banner: BannerData | null;
  /** Legal pages the store shows — themes link them in the footer (shared/policies). */
  policies: PolicyLink[];
};

/** A storefront legal page (`/policies/[type]`). */
export type PolicyLink = { type: PolicyType; title: string; short: string };

export type BannerData = {
  id: string;
  title: string;
  subtitle: string | null;
  image: string;
  /** Phone art; themes render it via `BannerImage`. */
  mobileImage: string | null;
  /** Button text — the merchant's own or the default "تسوق الآن". */
  cta: string;
  /** Where a click goes; null → image only. Render with `BannerLink`. */
  link: BannerLink | null;
};

/** A merchant image or banner placed between home sections, its link resolved
 *  on the server (lib/home-blocks). Rendered for every theme by
 *  `renderSections` (shared/sections.tsx) — themes don't handle it. */
export type HomeBlockView = {
  id: string;
  kind: "image" | "banner";
  image?: string;
  mobileImage?: string;
  ratio?: number;
  mobileRatio?: number;
  width: "full" | "contained";
  alt: string;
  link: BannerLink | null;
  headline?: string;
  subheadline?: string;
  buttonText?: string;
  textAlign?: "left" | "center" | "right";
  overlayOpacity?: number;
};

/** What the store's products fit (makes → models → years) and its brands. */
export type FinderData = { facets: FitFacet[]; brands: { name: string; count: number }[] };

export type HomeViewProps = {
  store: { id: string; name: string; slug: string; description: string | null };
  dir: "rtl" | "ltr";
  banners: BannerData[];
  categories: CategoryLink[];
  featured: ProductCardData[];
  latest: ProductCardData[];
  bestSellers: ProductCardData[];
  sections: HomePageSections;
  sectionContent: SectionContentMap;
  layout: ThemeLayout;
  /** Store WhatsApp (raw) — for chat hand-offs such as sending a prescription. */
  whatsapp: string | null;
  /** Images and banners placed between sections, by block id (order is in `sections.sectionOrder`). */
  blocks: Record<string, HomeBlockView>;
  /** Only for themes that set `usesFitment`. */
  finder?: FinderData;
};

export type ListingViewProps = {
  store: { name: string; slug: string };
  products: ProductCardData[];
  categories: CategoryLink[];
  query: ProductsQuery;
  total: number;
  totalPages: number;
  pageSize: number;
  dir: "rtl" | "ltr";
  /** Cheapest / most expensive active product — hints for the price filter. */
  priceBounds: { min: number; max: number } | null;
  /** Values that exist across the store's active products (for filters). */
  facets: { brands: string[]; sizes: string[]; colors: string[] };
};

export type CategoriesIndexViewProps = {
  store: { name: string; slug: string };
  categories: CategoryLink[];
};

export type CategoryViewProps = {
  store: { name: string; slug: string };
  category: CategoryLink;
  products: ProductCardData[];
  otherCategories: CategoryLink[];
};

export type WholesaleTier = { minQty: number; maxQty?: number; price: number };

export type BundleItem = {
  productId: string;
  productName: string;
  quantity: number;
  image: string;
};

export type ReviewData = {
  id: string;
  customerName: string;
  customerAvatar: string | null;
  rating: number;
  title: string | null;
  content: string;
  verifiedPurchase: boolean;
  reviewDate: Date;
};

export type ProductDetailData = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  gallery: string[];
  description: string | null;
  brand: string | null;
  sku: string | null;
  weight: number | null;
  stock: number;
  isFeatured: boolean;
  sizes: string[];
  colors: string[];
  wholesaleOptions: WholesaleTier[] | null;
  type: string;
  bundleItems: BundleItem[] | null;
  category: { id: string; name: string; slug: string };
  /** The merchant's own "key: value" details (product form → خصائص مخصصة). */
  attributes: ProductAttribute[];
  /** A file or link handed over on the order page once paid — no shipping, never runs out. */
  isDigital: boolean;
};

export type ShippingOption = {
  id: string;
  name: string;
  /** Piasters */
  price: number;
  estimatedDays: number | null;
};

export type ProductViewProps = {
  store: { id: string; name: string; slug: string };
  product: ProductDetailData;
  /** Approved reviews only. */
  reviews: ReviewData[];
  /** The merchant lets shoppers write a review here (each one waits for approval) — themes render `WriteReview`. */
  acceptsReviews: boolean;
  related: ProductCardData[];
  shipping: ShippingOption[];
  /** Store WhatsApp (raw) — for "ask about this product". */
  whatsapp: string | null;
};

export type CartViewProps = {
  storeSlug: string;
  cart: Awaited<ReturnType<typeof import("@/actions/store/cart.actions").GetCartItemsAction>>;
  notice: {
    couponStatus?: string;
    couponMessage?: string;
    stockChanged: boolean;
  };
};

export type CheckoutPaymentMethod = {
  key: string;
  label: string;
  /**
   * Manual transfer: where the shopper sends the money (the merchant's number,
   * InstaPay address or account). Set → CheckoutForm asks for "paid from" and a
   * screenshot before placing the order (lib/payments/manual-proof.ts).
   */
  transferTo?: string | null;
  /** With `transferTo`: which of the two the merchant requires (the other is optional). */
  proof?: { payer: boolean; screenshot: boolean } | null;
  /** Cash on delivery only: the store asks for a deposit up front (lib/payments/cod-deposit.ts). */
  deposit?: CheckoutDeposit | null;
};

/** A deposit on cash on delivery, as the checkout shows it (amounts in the store's units, like the cart summary). */
export type CheckoutDeposit = {
  /** What this order asks for. */
  amount: number;
  /**
   * Only some numbers are asked (risky ones / new customers): the form asks the
   * server at submit, with the phone typed, whether this one is.
   */
  conditional: boolean;
  /** The merchant's own line to shoppers. */
  note: string | null;
  /** How it can be paid, in the store's order: manual transfers (with where to send) and/or "paymob". */
  methods: { key: string; label: string; transferTo: string | null }[];
  /** What a transfer must come with (the store's proof rules). */
  proof: { payer: boolean; screenshot: boolean };
};

/** What the order action answers when it can't place the order (it redirects when it can). */
export type CheckoutResult = {
  error?: string;
  /** Cash on delivery: the store asks this order for a deposit (CheckoutDeposit.conditional). */
  depositRequired?: boolean;
};

export type CheckoutViewProps = {
  storeSlug: string;
  cart: CartViewProps["cart"];
  paymentMethods: CheckoutPaymentMethod[];
  /** Server action that validates the form and places the order — redirects on success. */
  createOrder: (formData: FormData) => Promise<CheckoutResult>;
  /** Terms / return policy links shown before the order button (forward to CheckoutForm). */
  legal: CheckoutLegal;
};

export type CheckoutLegal = {
  /** The shopper must tick the box before ordering (merchant setting). */
  requireConsent: boolean;
  /** Pages the shopper agrees to — empty when the store hides both. */
  links: { label: string; href: string }[];
};

export type AboutViewProps = {
  store: { name: string; slug: string };
  logo: string | null;
  coverImage: string | null;
  description: string | null;
  contact: StoreContact;
  productCount: number;
  categoryCount: number;
};

export type ContactViewProps = {
  store: { name: string; slug: string };
  contact: StoreContact;
};

export type TrackViewProps = {
  store: { name: string; slug: string };
  /** Store WhatsApp — for "ask about this order". */
  whatsapp: string | null;
  /** Pre-filled order number (`/track?order=A1B2C3`). */
  initialCode: string;
  /** Opened from a signed link (emails, WhatsApp) — shown without a search. */
  order: TrackedOrder | null;
};

export type PolicyViewProps = {
  store: { name: string; slug: string };
  policy: {
    type: PolicyType;
    title: string;
    blocks: PolicyBlock[];
    /** When the merchant last edited it (ISO); null while it's the ready-made text. */
    updatedAt: string | null;
  };
  /** Every policy the store shows (this one included), for switching between them. */
  policies: PolicyLink[];
};

export type StorefrontTheme = {
  Header: ComponentType<{ shell: StoreShell }>;
  Footer: ComponentType<{ shell: StoreShell }>;
  Home: ComponentType<HomeViewProps>;
  ProductListing: ComponentType<ListingViewProps>;
  CategoriesIndex: ComponentType<CategoriesIndexViewProps>;
  Category: ComponentType<CategoryViewProps>;
  Product: ComponentType<ProductViewProps>;
  Cart: ComponentType<CartViewProps>;
  Checkout: ComponentType<CheckoutViewProps>;
  About: ComponentType<AboutViewProps>;
  Contact: ComponentType<ContactViewProps>;
  /** Order tracking — page chrome around the shared `OrderTracker` (shared/track). */
  Track: ComponentType<TrackViewProps>;
  /** A legal page — page chrome around the shared `PolicyDocument` (shared/policies). */
  Policy: ComponentType<PolicyViewProps>;
  /** Closed storefront: lapsed subscription, or paused by the merchant (`pause`). */
  StoreClosed: ComponentType<StoreClosedProps>;
  /** The theme has a model finder: the home page loads `finder` for it. */
  usesFitment?: boolean;
  /** className applied to the storefront root (scopes the theme's CSS). */
  rootClassName: string;
};
