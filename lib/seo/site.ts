import type { Metadata } from "next";

// SEO of casho.store itself (the marketing site). Stores have their own:
// lib/seo/page-meta.ts and lib/seo/store-seo.ts.

const ROOT_DOMAIN = process.env.ROOT_DOMAIN || process.env.NEXT_PUBLIC_ROOT_DOMAIN || "casho.store";

/** The marketing site's one address. Not APP_URL: that may point at the dashboard's host. */
export const SITE_URL = `https://${ROOT_DOMAIN}`;
/** Where /login and /register really answer (proxy.ts sends the root domain's there). */
export const APP_HOST_URL = `https://app.${ROOT_DOMAIN}`;

/** The name search results show next to the pages. "كاشو" alone is also the cashew nut and other companies, so titles pair it with Casho. */
export const SITE_NAME = "كاشو";

const OG_IMAGE = { url: "/og-home.jpg", width: 1200, height: 630 };

export const ORG_ID = `${SITE_URL}/#org`;
export const SITE_ID = `${SITE_URL}/#site`;

/** Casho's own profiles. Only addresses we control: this is how Google tells our Casho from the others. */
const PROFILES = ["https://www.facebook.com/1101588033035528"];

/**
 * Metadata of one casho.store page. Next merges metadata shallowly, so a page
 * with its own `openGraph` loses the layout's image and a page without one
 * inherits the home page's title and URL. Every public page goes through here.
 */
export function sitePageMetadata({
  title,
  description,
  path,
  image,
  type = "website",
  keywords,
}: {
  title: string;
  description: string;
  /** Root-relative, or absolute for a page that answers on another host. */
  path: string;
  /** null = the route has its own opengraph-image file. */
  image?: string | null;
  type?: "website" | "article";
  keywords?: string[];
}): Metadata {
  const images = image === null ? undefined : [image ? { url: image, alt: title } : { ...OG_IMAGE, alt: title }];
  return {
    title,
    description,
    ...(keywords && { keywords }),
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: "ar_EG", type, ...(images && { images }) },
    twitter: { card: "summary_large_image", title, description, ...(images && { images: images.map((i) => i.url) }) },
  };
}

export const organizationNode = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: SITE_NAME,
  alternateName: ["Casho", "Casho Store", "كاشو ستور"],
  url: SITE_URL,
  logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-512.png`, width: 512, height: 512 },
  description: "منصة مصرية لإنشاء المتاجر الإلكترونية وإدارة الكاشير والمخزون من مكان واحد.",
  email: "cashostore0@gmail.com",
  telephone: "+201014344053",
  address: {
    "@type": "PostalAddress",
    streetAddress: "58 شارع الحجاز، برج أمون، مصر الجديدة",
    addressLocality: "القاهرة",
    addressCountry: "EG",
  },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    telephone: "+201014344053",
    email: "cashostore0@gmail.com",
    areaServed: "EG",
    availableLanguage: ["ar", "en"],
  },
  areaServed: { "@type": "Country", name: "Egypt" },
  sameAs: PROFILES,
};

export const websiteNode = {
  "@type": "WebSite",
  "@id": SITE_ID,
  name: SITE_NAME,
  alternateName: ["Casho", "كاشو Casho", ROOT_DOMAIN],
  url: `${SITE_URL}/`,
  inLanguage: "ar",
  publisher: { "@id": ORG_ID },
};

/** The trail Google shows instead of the bare URL. `path` is root-relative; the home page is added first. */
export function breadcrumbNode(trail: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: SITE_NAME, path: "" }, ...trail].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}${c.path}`,
    })),
  };
}

/** Only for questions that are visible on the same page. */
export function faqNode(items: readonly { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes });

/** A link inside our own site (opens in the same tab and passes its weight). */
export function isInternalHref(href: string | undefined | null) {
  if (!href) return false;
  if (href.startsWith("#") || (href.startsWith("/") && !href.startsWith("//"))) return true;
  return href === SITE_URL || href.startsWith(`${SITE_URL}/`);
}
