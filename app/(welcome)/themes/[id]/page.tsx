import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ThemeDetail from "../../_components/themes/ThemeDetail";
import FinalCTA from "../../_components/apple/FinalCTA";
import { THEME_CATALOG, THEME_FIELDS, catalogTheme } from "@/lib/themes-catalog/catalog";
import { demoStoreUrl, loadLiveDemos } from "@/lib/themes-catalog/server";
import { jsonLd } from "@/lib/seo/store-seo";
import "../../_components/themes/themes.css";

const BASE_URL = "https://casho.store";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return THEME_CATALOG.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const theme = catalogTheme(id);
  if (!theme) return {};
  const fields = theme.fields.filter((f) => f !== "general").map((f) => THEME_FIELDS[f].ar);
  return {
    title: `ثيم ${theme.name.ar} لمتجرك الإلكتروني — ${theme.bestFor.ar} | ثيمات كاشو`,
    description: `${theme.tagline.ar} ${theme.about.ar}`.slice(0, 300),
    alternates: { canonical: `/themes/${theme.id}` },
    keywords: [theme.name.ar, theme.name.en, `ثيم ${theme.bestFor.ar}`, ...fields.map((f) => `ثيم متجر ${f}`), "ثيمات كاشو"],
    openGraph: {
      title: `${theme.name.ar} — ثيمات كاشو`,
      description: theme.tagline.ar,
      type: "website",
      url: `/themes/${theme.id}`,
    },
  };
}

export default async function ThemePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const theme = catalogTheme(id);
  if (!theme) notFound();

  const liveDemos = await loadLiveDemos();
  const demoUrl = theme.demo && liveDemos.includes(theme.demo) ? demoStoreUrl(theme.demo) : null;
  const url = `${BASE_URL}/themes/${theme.id}`;

  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${theme.name.ar} — ثيمات كاشو`,
      url,
      inLanguage: "ar",
      description: theme.about.ar,
      isPartOf: { "@type": "CollectionPage", name: "ثيمات كاشو", url: `${BASE_URL}/themes` },
      primaryImageOfPage: theme.shot ? `${BASE_URL}/themes/${theme.id}-desktop.webp` : undefined,
      about: {
        "@type": "CreativeWork",
        name: theme.name.ar,
        alternateName: theme.name.en,
        description: theme.about.ar,
        genre: "Ecommerce store theme",
        keywords: theme.fields.map((f) => THEME_FIELDS[f].ar).join("، "),
        creator: { "@type": "Organization", name: "كاشو", url: BASE_URL },
        ...(demoUrl ? { workExample: { "@type": "WebSite", name: `${theme.name.ar} — مثال`, url: demoUrl } } : {}),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "كاشو", item: BASE_URL },
        { "@type": "ListItem", position: 2, name: "ثيمات كاشو", item: `${BASE_URL}/themes` },
        { "@type": "ListItem", position: 3, name: theme.name.ar, item: url },
      ],
    },
  ];

  return (
    <div className="al">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <ThemeDetail id={theme.id} demoUrl={demoUrl} liveDemos={liveDemos} />
      <FinalCTA />
    </div>
  );
}
