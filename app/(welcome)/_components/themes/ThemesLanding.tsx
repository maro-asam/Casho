"use client";

import FaqList from "../apple/FaqList";
import Reveal from "../apple/Reveal";
import SectionHead from "../apple/SectionHead";
import ThemesGallery from "./ThemesGallery";
import ThemesHero from "./ThemesHero";
import { useThemesCopy } from "./copy";

/** casho.store/themes: the hero, every theme with its filters, what all of them share, FAQ. */
export default function ThemesLanding({ popular, liveDemos }: { popular: string[]; liveDemos: string[] }) {
  const { why, faq } = useThemesCopy();
  return (
    <>
      <ThemesHero />
      <ThemesGallery popular={popular} liveDemos={liveDemos} />

      <section aria-labelledby="themes-why" className="al-section al-section-surface">
        <SectionHead id="themes-why" title={why.title} />
        <Reveal className="al-container-wide al-body">
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {why.items.map((item) => (
              <div key={item.title} className="al-tile p-7">
                <dt className="al-item-title">{item.title}</dt>
                <dd className="al-item-note mt-1.5">{item.text}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      <section aria-labelledby="themes-faq" className="al-section">
        <SectionHead id="themes-faq" title={faq.title} />
        <div className="al-container al-body">
          <FaqList items={faq.items.map((item) => ({ question: item.q, answer: item.a }))} />
        </div>
      </section>
    </>
  );
}
