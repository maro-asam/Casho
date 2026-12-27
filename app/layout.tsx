// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore

// ! Author : Maro Asam

import "./globals.css";
import type { Metadata } from "next";
import { Cairo, Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import NextTopLoader from "nextjs-toploader";
import { cn } from "@/lib/utils";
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
  metadataBase: new URL("https://casho.store"),

  verification: {
    google: "RI4hEmywBWkqnDsiidR5uwHT-H1fdZ3CzU2Y6f-d8Zw",
  },

  title: "كاشو | متجر أونلاين وكاشير ومخزون في سيستم واحد",

  description:
    "كاشو منصة مصرية تعمل بيها متجرك الأونلاين وكاشير محلك على نفس المخزون. ثيمات لكل مجال، دفع بفودافون كاش وإنستاباي والكروت، وشحن ببوسطة وأرامكس.",

  keywords: [
    "كاشو",
    "Casho",
    "متجر إلكتروني",
    "إنشاء متجر إلكتروني",
    "منصة تجارة إلكترونية",
    "بيع أونلاين",
    "متجر اون لاين",
    "متجر إلكتروني مصر",
    "بديل شوبيفاي عربي",
    "بيع منتجات أونلاين",
    "متجر ملابس أونلاين",
    "عمل متجر إلكتروني",
    "منصة متاجر عربية",
  ],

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
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/favicon.ico",
  },

  openGraph: {
    title: "كاشو | متجر أونلاين وكاشير ومخزون في سيستم واحد",
    description:
      "متجرك الأونلاين وكاشير محلك على نفس المخزون، من أول طلب لحد الفرع التاني. جرّب ٣ أيام مجانًا.",
    url: "https://casho.store",
    siteName: "Casho",
    locale: "ar_EG",
    type: "website",
    images: [
      {
        // WhatsApp and Facebook don't show SVG share images: a real 1200×630 picture of the hero.
        url: "/og-home.jpg",
        width: 1200,
        height: 630,
        alt: "كاشو: متجر أونلاين وكاشير ومخزون في سيستم واحد",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "كاشو | متجر أونلاين وكاشير ومخزون في سيستم واحد",
    description:
      "متجرك الأونلاين وكاشير محلك على نفس المخزون، من أول طلب لحد الفرع التاني.",
    images: ["/og-home.jpg"],
    creator: "@casho",
  },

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
