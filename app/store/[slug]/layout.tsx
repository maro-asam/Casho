import { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { tagStorefrontPage } from "@/lib/store/storefront-cache";
import { isStudioPreview, withStudioDraft } from "@/lib/studio/storefront-draft";
import { resolveStoreTheme } from "@/constants/store-themes";
import { buildThemeCSSString } from "@/lib/theme/build-css-vars";
import { storeAppearanceConfig } from "@/lib/theme/appearance";
import { StoreThemeProvider } from "./_context/StoreThemeContext";
import { getStoreFont } from "@/constants/arabic-fonts";
import type { StoreNavbarVariant } from "@/constants/store-navbar";
import type { ThemeCustomization } from "@/types/store-theme.types";
import { StoreBuilderBridge } from "./_components/StoreBuilderBridge";
import { StoreAppearance } from "./_components/StoreAppearance";
import { CustomDomainLinks } from "./_components/CustomDomainLinks";
import { CouponLinkCapture } from "./_components/CouponLinkCapture";
import { Suspense } from "react";
import { CashoAnalytics } from "@/components/analytics/CashoAnalytics";
import { StoreConversionLayer } from "./_components/conversion/StoreConversionLayer";
import { StorePixels } from "./_components/pixels/StorePixels";
import { hasAnyPixel, isValidPixelId, type StorePixelConfig } from "@/lib/pixels/shared";
import { getStorefrontTheme } from "./_themes";
import { StudioAnchor } from "./_themes/shared/studio-anchor";
import type { StoreShell } from "./_themes/types";
import { getStoreCategoryLinks, liveBannersQuery, toBannerData } from "./_lib/storefront";
import { POLICY_LABELS, readStoredPolicies, visiblePolicyTypes } from "@/lib/store-policies";
import StorefrontI18nProvider from "@/lib/i18n/storefront/provider";
import { applyStoreCurrency, applyStoreLocale, loadStoreLocale } from "@/lib/i18n/storefront/server";
import { toStoreCurrency } from "@/lib/store/currency";
import { st, toStoreLocale } from "@/lib/i18n/storefront";
import { defaultStoreTitle, storeIndexBlock } from "@/lib/seo/indexing";
import { loadStoreSeoFacts, metaText } from "@/lib/seo/store-seo";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildStoreUrl(slug: string) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://casho.store";
  try {
    const url = new URL(appUrl);
    return `https://${slug}.${url.host}`;
  } catch {
    return `https://${slug}.casho.store`;
  }
}

function getAbsoluteImageUrl(image: string | null | undefined) {
  if (!image) return undefined;
  if (image.startsWith("http://") || image.startsWith("https://")) return image;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://casho.store";
  try {
    return new URL(image, appUrl).toString();
  } catch {
    return undefined;
  }
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!slug) return {};
  const locale = await loadStoreLocale(slug);

  const store = await prisma.store.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      customDomain: true,
      customDomainStatus: true,
      subscriptionStatus: true,
      settings: {
        select: {
          description: true,
          seoTitle: true,
          seoDescription: true,
          seoKeywords: true,
          ogTitle: true,
          ogDescription: true,
          ogImage: true,
          isIndexed: true,
          logo: true,
          googleSiteVerification: true,
        },
      },
    },
  });

  if (!store) return {};

  // What the store sells names its default title and description, so a search
  // engine knows more than the name; the merchant's own SEO text always wins.
  const facts = await loadStoreSeoFacts(store.id);
  const sep = locale === "en" ? ", " : "، ";
  const title = store.settings?.seoTitle || defaultStoreTitle(store.name, facts.items, sep);
  const description =
    store.settings?.seoDescription ||
    metaText(store.settings?.description) ||
    (facts.items.length
      ? st("تسوّق {0} من {1} — {2} منتج متاح، اطلب أونلاين بسهولة.", facts.items.slice(0, 3).join(sep), store.name, facts.realProducts)
      : st("تصفح منتجات {0} واطلب بسهولة من خلال المتجر الإلكتروني.", store.name));

  // A live custom domain is the store's real address — tell search engines so.
  const url =
    store.customDomain && store.customDomainStatus === "ACTIVE" ? `https://${store.customDomain}` : buildStoreUrl(store.slug);
  const image =
    getAbsoluteImageUrl(store.settings?.ogImage) ||
    getAbsoluteImageUrl(store.settings?.logo);

  // Off by the merchant, closed, or only the onboarding sample catalog (the same
  // in many stores) → out of search results until that changes.
  const indexBlock = storeIndexBlock({
    isIndexed: store.settings?.isIndexed,
    subscriptionStatus: store.subscriptionStatus,
    realProducts: facts.realProducts,
  });

  const logo = getAbsoluteImageUrl(store.settings?.logo);

  return {
    // Relative canonicals/OG urls on child pages resolve against the store's real address.
    metadataBase: new URL(url),
    // Pages set their own title; the store name is appended — "Product | Store".
    title: { default: title, template: `%s | ${store.name}` },
    description,
    applicationName: store.name,
    icons: logo ? { icon: logo, shortcut: logo, apple: logo } : undefined,
    keywords: store.settings?.seoKeywords ?? [],
    // No canonical here: it would be inherited by every page and point them all at the home page.
    ...(store.settings?.googleSiteVerification && { verification: { google: store.settings.googleSiteVerification } }),
    robots: !indexBlock
      ? { index: true, follow: true }
      : indexBlock === "off"
        ? { index: false, follow: false, nocache: true }
        : { index: false, follow: true },
    openGraph: {
      title: store.settings?.ogTitle || title,
      description: store.settings?.ogDescription || description,
      url,
      siteName: store.name,
      type: "website",
      locale: locale === "en" ? "en_US" : "ar_EG",
      images: image ? [{ url: image, width: 1200, height: 630, alt: store.name }] : [],
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: store.settings?.ogTitle || title,
      description: store.settings?.ogDescription || description,
      images: image ? [image] : [],
    },
  };
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export default async function StoreLayout({ children, params }: LayoutProps) {
  const { slug } = await params;
  if (!slug) return notFound();

  const [store] = await Promise.all([
    prisma.store.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        showPoweredByCasho: true,
        poweredByRemovalEnabled: true,
        banners: liveBannersQuery(1),
        pixelSettings: { select: { metaPixelId: true, tiktokPixelId: true, snapPixelId: true } },
        settings: {
          select: {
            logo: true,
            logoRadius: true,
            logoSize: true,
            themeId: true,
            fontId: true,
            storeLanguage: true,
            storeCurrency: true,
            primaryColor: true,
            secondaryColor: true,
            navbarVariant: true,
            announcementText: true,
            themeConfig: true,
            showStoreName: true,
            description: true,
            email: true,
            whatsappNumber: true,
            instagram: true,
            facebook: true,
            tiktok: true,
            policies: true,
          },
        },
      },
    }),
    // Lets revalidateStorefront(slug) expire this page when the store changes.
    tagStorefrontPage(slug),
  ]);

  if (!store) return notFound();
  // The owner previewing in the Studio sees their unpublished draft.
  store.settings = await withStudioDraft(store.id, store.settings);

  // ── Resolve theme ──────────────────────────────────────────────────────
  // Priority (highest → lowest):
  //   1. themeConfig JSON (full merchant customization)
  //   2. Legacy primaryColor / secondaryColor overrides
  //   3. themeId preset defaults
  const themeConfig = store.settings?.themeConfig as ThemeCustomization | null;

  const resolvedTheme = resolveStoreTheme(
    themeConfig?.presetId ?? store.settings?.themeId,
    themeConfig,
    store.settings?.primaryColor,
    store.settings?.secondaryColor,
  );

  // ── Navbar ─────────────────────────────────────────────────────────────
  // Merchant can override via navbarVariant in StoreSettings, otherwise
  // falls back to the theme preset's default.
  const navbarVariant = (
    store.settings?.navbarVariant || resolvedTheme.layout.navbar
  ) as StoreNavbarVariant;

  // ── Language & Font ────────────────────────────────────────────────────
  const storeLanguage = await applyStoreLocale(toStoreLocale(store.settings?.storeLanguage));
  const storeCurrency = applyStoreCurrency(toStoreCurrency(store.settings?.storeCurrency));
  const storeDir = storeLanguage === "en" ? "ltr" : "rtl";
  const font = getStoreFont(store.settings?.fontId);

  // ── Merchant ad pixels (only ids that pass the strict format) ──────────
  const px = store.pixelSettings;
  const pixelConfig: StorePixelConfig = {
    meta: isValidPixelId("meta", px?.metaPixelId) ? px.metaPixelId : null,
    tiktok: isValidPixelId("tiktok", px?.tiktokPixelId) ? px.tiktokPixelId : null,
    snap: isValidPixelId("snap", px?.snapPixelId) ? px.snapPixelId : null,
  };

  // ── CSS custom properties ──────────────────────────────────────────────
  const themeCSS = buildThemeCSSString(resolvedTheme, font.family);
  const appearance = storeAppearanceConfig({
    colorMode: resolvedTheme.layout.colorMode,
    modeToggle: resolvedTheme.layout.modeToggle,
    studio: await isStudioPreview(store.id),
  });

  // ── Theme components + shared chrome data ───────────────────────────────
  const theme = getStorefrontTheme(resolvedTheme.id);
  const settings = store.settings;
  const shell: StoreShell = {
    id: store.id,
    name: store.name,
    slug: store.slug,
    logo: settings?.logo ?? null,
    logoRadius: settings?.logoRadius ?? 8,
    logoSize: settings?.logoSize ?? 80,
    showStoreName: settings?.showStoreName ?? true,
    announcementText: settings?.announcementText ?? null,
    description: settings?.description ?? null,
    contact: {
      email: settings?.email ?? null,
      whatsapp: settings?.whatsappNumber ?? null,
      instagram: settings?.instagram ?? null,
      facebook: settings?.facebook ?? null,
      tiktok: settings?.tiktok ?? null,
    },
    categories: await getStoreCategoryLinks(store.id),
    navbarVariant,
    showPoweredByCasho: store.poweredByRemovalEnabled ? store.showPoweredByCasho : true,
    dir: storeDir,
    banner: toBannerData(store.banners, settings?.whatsappNumber)[0] ?? null,
    policies: visiblePolicyTypes(readStoredPolicies(settings?.policies)).map((type) => ({ type, title: st(POLICY_LABELS[type].title), short: st(POLICY_LABELS[type].short) })),
  };

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href={font.googleUrl} />

      {/*
        Inject theme CSS vars + grid rules as a stylesheet rule instead of inline
        styles. Using a <style> block lets the other appearance's block (`.dark` or
        `.light .store-theme-root`) override the base vars when StoreAppearance puts
        that class on <html>, which inline styles cannot do (inline specificity is highest).
      */}
      <style>{themeCSS}</style>

      {/*
        StoreThemeProvider is a Client Component, but it receives a serializable
        ResolvedTheme object from this Server Component — this is valid in Next.js.
        CSS vars are injected via the <style> block above; the class wires it up.
      */}
      {storeLanguage === "en" && (
        // The root <html> is rendered rtl/ar for the whole app. Flip it before the
        // first paint so [dir=rtl] rules and portals don't flash right-to-left
        // (the provider keeps it in sync after hydration).
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.dir="ltr";document.documentElement.lang="en"' }} />
      )}
      <StoreAppearance config={appearance}>
      <StorefrontI18nProvider locale={storeLanguage} currency={storeCurrency}>
      <StoreThemeProvider theme={resolvedTheme}>
        <StoreBuilderBridge />
        <CustomDomainLinks storeSlug={store.slug} />
        <Suspense fallback={null}>
          <CouponLinkCapture storeSlug={store.slug} />
        </Suspense>
        {/* Visits (the merchant's counter) + the Analytics Center, scoped to this store. */}
        <CashoAnalytics rootDomain={process.env.ROOT_DOMAIN || "casho.store"} storeId={store.id} />
        {hasAnyPixel(pixelConfig) && <StorePixels config={pixelConfig} />}
        {/* Studio layout choices that themes style globally (card style, spacing, motion,
            Casho Medical's pharmacy features, Casho Waraq's book look, Casho Clothes's
            sticky buy bar and stock counter, Casho Warsha's model check). */}
        <div
          dir={storeDir}
          data-card={resolvedTheme.layout.productCardStyle}
          data-density={resolvedTheme.layout.density}
          data-motion={resolvedTheme.layout.animations}
          data-pharmacy={resolvedTheme.layout.pharmacy === false ? "off" : undefined}
          data-books={resolvedTheme.layout.books === false ? "off" : undefined}
          data-sticky-buy={resolvedTheme.layout.stickyBuy === false ? "off" : undefined}
          data-fit={resolvedTheme.layout.fitCheck === false ? "off" : undefined}
          data-stock-count={resolvedTheme.layout.stockCount === false ? "off" : undefined}
          // `relative` makes the root the containing block of sr-only elements (the
          // skip link, hidden labels). Without it they hang off the page itself,
          // body's overflow-x-hidden can't clip them, and in an English (ltr) store
          // inside the rtl document their -1px margin scrolls the page sideways.
          className={`store-theme-root ${theme.rootClassName} relative flex min-h-dvh flex-col`}
        >
          <a
            href="#store-main"
            className="sr-only z-50 rounded-md bg-background px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
          >
            {st("انتقل للمحتوى")}
          </a>
          <StudioAnchor id="header" />
          <theme.Header shell={shell} />
          <StudioAnchor id="__end" />

          <main id="store-main" className="flex-1">
            {children}
          </main>

          <StudioAnchor id="footer" />
          <theme.Footer shell={shell} />
          <StudioAnchor id="__end" />

          <StoreConversionLayer
            storeId={store.id}
            storeSlug={store.slug}
          />
        </div>
      </StoreThemeProvider>
      </StorefrontI18nProvider>
      </StoreAppearance>
    </>
  );
}
