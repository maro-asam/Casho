"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { useLandingCopy } from "./copy";
import SectionHead from "./SectionHead";

export default function ThemesRail() {
  const c = useLandingCopy().themes;
  const { lang } = useLang();
  const railRef = useRef<HTMLDivElement>(null);

  // In RTL the rail scrolls the other way; "next" always moves toward the end.
  const scrollBy = (dir: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    const step = (rail.firstElementChild as HTMLElement | null)?.offsetWidth ?? 320;
    rail.scrollBy({ left: dir * (step + 20) * (lang === "ar" ? -1 : 1), behavior: "smooth" });
  };

  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;

  return (
    <section id="themes" aria-labelledby="themes-title" className="al-section al-section-surface scroll-mt-16 overflow-hidden">
      <SectionHead id="themes-title" eyebrow={c.eyebrow} title={c.title} accent={c.accent} subtitle={c.subtitle} />

      <div ref={railRef} className="al-rail al-body">
        {c.items.map((item) => (
          <article key={item.id} className="w-[78vw] max-w-[340px] sm:w-[340px]">
            <Link href={`/themes/${item.id}`} className="group block">
              <ThemeShot id={item.id} />
              <h3 className="al-item-title mt-5 group-hover:underline">{item.name}</h3>
              <p className="al-item-note">{item.note}</p>
            </Link>
          </article>
        ))}
      </div>

      <div className="al-container mt-4 flex items-center justify-between gap-3">
        <Link href="/themes" className="al-link">
          {lang === "ar" ? "شوف كل الثيمات" : "See all themes"}
        </Link>
        <div className="flex gap-3">
        <button type="button" onClick={() => scrollBy(-1)} aria-label={c.prev} className="al-icon-btn">
          <Prev className="size-5" strokeWidth={2} />
        </button>
        <button type="button" onClick={() => scrollBy(1)} aria-label={c.next} className="al-icon-btn">
          <Next className="size-5" strokeWidth={2} />
        </button>
        </div>
      </div>
    </section>
  );
}

/** The theme on its demo store: the real home page, cropped to the card. */
function ThemeShot({ id }: { id: string }) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-(--al-r-lg) shadow-[inset_0_0_0_0.5px_var(--al-hair)]">
      <Image src={`/themes/${id}-mobile.webp`} alt="" fill sizes="340px" className="object-cover object-top" />
    </div>
  );
}
