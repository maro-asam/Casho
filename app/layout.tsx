// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore

// ! Author : Maro Asam

import "./globals.css";
import type { Metadata } from "next";
import { Cairo, Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import NextTopLoader from "nextjs-toploader";
import { cn } from "@/lib/utils";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";
import { SiteThemeProvider } from "@/theme/theme-provider";
import { MetaPixel } from "@/components/meta/meta-pixel";
import { Analytics } from "@vercel/analytics/next";
import { CashoAnalytics } from "@/components/analytics/CashoAnalytics";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const cairoFont = Cairo({
  subsets: ["arabic"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  verification: {
    google: "RI4hEmywBWkqnDsiidR5uwHT-H1fdZ3CzU2Y6f-d8Zw",
  },

  // Defaults for a page that sets none. Every public page sets its own through
  // sitePageMetadata (lib/seo/site.ts).
  title: "كاشو Casho | إنشاء متجر إلكتروني وسيستم كاشير في مصر",
  description:
    "اعمل متجرك الإلكتروني وكاشير محلك على نفس المخزون مع كاشو Casho. ثيمات عربية لكل مجال، دفع بفودافون كاش وإنستاباي، وشحن ببوسطة. جرّب ٣ أيام مجانًا.",

  authors: [{ name: "Casho Team" }],
  creator: "Casho",
  publisher: "Casho",

  // No canonical here: every page without its own would inherit it and point
  // Google at the home page. The home page sets its own.

  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  openGraph: {
    siteName: SITE_NAME,
    locale: "ar_EG",
    type: "website",
    // WhatsApp and Facebook don't show SVG share images: a real 1200×630 picture of the hero.
    images: [{ url: "/og-home.jpg", width: 1200, height: 630, alt: "كاشو Casho | إنشاء متجر إلكتروني وسيستم كاشير في مصر" }],
  },

  twitter: { card: "summary_large_image", images: ["/og-home.jpg"] },

  category: "Ecommerce",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={cn(cairoFont.className, cairoFont.variable, "font-sans", inter.variable)}
      suppressHydrationWarning
    >
      <body
        className={`antialiased mx-auto overflow-x-hidden`}
        cz-shortcut-listen="true"
        smooth-scroll="true"
      >
        <Analytics />
        <MetaPixel />
        {/* First-party analytics (lib/analytics) — Casho site + dashboard; storefronts mount their own. */}
        <CashoAnalytics rootDomain={process.env.ROOT_DOMAIN || "casho.store"} />

        <SiteThemeProvider>
          <main>
            <NextTopLoader />

            {children}
            <Toaster theme="light" dir="rtl" richColors position="top-center" />
          </main>
        </SiteThemeProvider>
      </body>
    </html>
  );
}
