"use client";

import { ArrowUpLeft, ArrowUpRight, Quote } from "lucide-react";
import type { TestimonialCard } from "@/lib/testimonials/public";
import { useLang } from "../../_i18n/LanguageContext";
import { useLandingCopy } from "./copy";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";

/** «آراء التجار»: real merchants' words, managed at /admin/testimonials. Hidden while empty (page.tsx). */
export default function Testimonials({ items }: { items: TestimonialCard[] }) {
  const c = useLandingCopy().testimonials;
  const { lang } = useLang();
  const Arrow = lang === "ar" ? ArrowUpLeft : ArrowUpRight;

  return (
    <section id="testimonials" aria-labelledby="testimonials-title" className="al-section al-section-surface scroll-mt-16">
      <SectionHead id="testimonials-title" eyebrow={c.eyebrow} title={c.title} accent={c.accent} />

      <ul className="tm-list al-container-wide al-body">
        {items.map((item, i) => (
          <Reveal as="li" key={item.id} delay={(i % 3) * 80} className="tm-card">
            <Quote aria-hidden className="tm-mark" strokeWidth={1.4} />
            <blockquote className="tm-quote">{item.quote}</blockquote>
            <div className="tm-who">
              <span className="tm-photo" aria-hidden>
                {item.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.photoUrl} alt="" loading="lazy" />
                ) : (
                  item.name.trim().charAt(0)
                )}
              </span>
              <span className="min-w-0">
                <span className="tm-name">{item.name}</span>
                {item.storeUrl ? (
                  <a href={item.storeUrl} target="_blank" rel="noopener" className="tm-store al-link">
                    {item.storeName}
                    <Arrow className="size-3.5" strokeWidth={2} aria-label={c.visit} />
                  </a>
                ) : (
                  <span className="tm-store">{item.storeName}</span>
                )}
              </span>
            </div>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
