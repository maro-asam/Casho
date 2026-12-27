"use client";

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

      <section aria-labelledby="themes-why" className="th-band th-band-gray">
        <div className="th-wrap th-split">
          <h2 id="themes-why" className="th-h2">
            {why.title}
          </h2>
          <dl className="th-why">
            {why.items.map((item) => (
              <div key={item.title}>
                <dt>{item.title}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="themes-faq" className="th-band">
        <div className="th-wrap th-split">
          <h2 id="themes-faq" className="th-h2">
            {faq.title}
          </h2>
          <div className="th-faq">
            {faq.items.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
