"use client";

import { useLang } from "../../_i18n/LanguageContext";
import { useLandingCopy } from "./copy";
import FaqList from "./FaqList";
import SectionHead from "./SectionHead";

export default function AppleFAQ() {
  const c = useLandingCopy().faq;
  const { t } = useLang();

  return (
    <section id="faq" aria-labelledby="faq-title" className="al-section scroll-mt-16">
      <SectionHead id="faq-title" eyebrow={c.eyebrow} title={c.title} accent={c.titleMuted} />

      <div className="al-container al-body">
        <FaqList items={t.faq.items} />
      </div>
    </section>
  );
}
