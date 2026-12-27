import type { Metadata } from "next";
import ThemesLanding from "../_components/themes/ThemesLanding";
import FinalCTA from "../_components/apple/FinalCTA";
import { THEMES_FAQ_AR } from "../_components/themes/copy";
import { THEME_CATALOG, THEME_FIELDS, trendingThemes } from "@/lib/themes-catalog/catalog";
import { loadLiveDemos, loadThemeUsage } from "@/lib/themes-catalog/server";
import { jsonLd } from "@/lib/seo/store-seo";
import "../_components/themes/themes.css";

const BASE_URL = "https://casho.store";
const COUNT = THEME_CATALOG.length;

export const metadata: Metadata = {
  title: `ثيمات كاشو — ${COUNT} ثيم جاهز لمتجرك الإلكتروني | Casho Themes`,
  description: `اختار من ${COUNT} ثيم متجر إلكتروني متصممين للسوق العربي: ملابس، مجوهرات، أثاث، قهوة، صيدليات، سوبر ماركت، شحن ألعاب وأكتر. فاتح وغامق، عربي وإنجليزي، وبتتغير من غير ما تخسر منتج.`,
  alternates: { canonical: "/themes" },
  keywords: ["ثيمات متاجر", "قوالب متجر إلكتروني", "ثيم متجر عربي", "تصميم متجر إلكتروني", "Casho themes", "ecommerce themes Arabic"],
  openGraph: {
    title: "ثيمات كاشو — Casho Themes",
    description: `${COUNT} ثيم متصممين للسوق العربي، لكل مجال. اختار ثيمك وابدأ تبيع.`,
    type: "website",
    url: "/themes",
  },
};

// Usage and demo stores are cached for an hour; the page follows.
export const revalidate = 3600;

export default async function ThemesPage() {
  const [usage, liveDemos] = await Promise.all([loadThemeUsage(), loadLiveDemos()]);
  const popular = trendingThemes(usage, COUNT).map((t) => t.id);

  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "ثيمات كاشو",
      alternateName: "Casho Themes",
      url: `${BASE_URL}/themes`,
      inLanguage: "ar",
      isPartOf: { "@type": "WebSite", name: "كاشو", url: BASE_URL },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: COUNT,
        itemListElement: THEME_CATALOG.map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${BASE_URL}/themes/${t.id}`,
          name: t.name.ar,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "كاشو", item: BASE_URL },
        { "@type": "ListItem", position: 2, name: "ثيمات كاشو", item: `${BASE_URL}/themes` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: THEMES_FAQ_AR.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <div className="al">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <ThemesLanding popular={popular} liveDemos={liveDemos} />
      <FinalCTA />
      {/* Plain links to every theme and field for crawlers that skip scripts. */}
      <nav aria-label="كل ثيمات كاشو" className="sr-only">
        <ul>
          {THEME_CATALOG.map((t) => (
            <li key={t.id}>
              <a href={`/themes/${t.id}`}>
                {t.name.ar} — {t.tagline.ar} ({t.fields.map((f) => THEME_FIELDS[f].ar).join("، ")})
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
