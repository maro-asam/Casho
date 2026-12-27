"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useLang } from "../../_i18n/LanguageContext";
import { catalogTheme, type CatalogTheme } from "@/lib/themes-catalog/catalog";
import ThemeArt, { themeVars } from "./ThemeArt";
import { useThemesCopy } from "./copy";

// The stores on the wall: all have real screenshots.
const SHOW = ["warsha", "bunn", "hendam", "marsam", "beit", "farha", "clothes", "waraq", "qirat"].map((id) => catalogTheme(id)).filter((t): t is CatalogTheme => !!t?.shot);
const N = SHOW.length;
const HALF = Math.floor(N / 2);
const EVERY = 3800;

/** Places from the middle, the short way round: 0, ±1, ±2 are on the wall. */
const offset = (i: number, active: number) => ((i - active + N + HALF) % N) - HALF;

/**
 * The gallery's opening, on Casho blue like the home page: a curved wall of
 * real stores, one per theme, turning by itself. Phones get the phone screens.
 */
export default function ThemesHero() {
  const c = useThemesCopy().hero;
  const { lang } = useLang();
  const reduce = !!useReducedMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const touch = useRef<number | null>(null);
  const theme = SHOW[active];
  const rtl = lang === "ar";
  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const running = playing && !held && !reduce;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      if (!document.hidden) setActive((a) => (a + 1) % N);
    }, EVERY);
    return () => clearInterval(timer);
  }, [running]);

  // Once the visitor steers, the wall stops turning by itself.
  const go = (i: number) => {
    setPlaying(false);
    setActive((i + N) % N);
  };
  const swipe = (x: number) => {
    const dx = touch.current === null ? 0 : x - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 40) go(active + (dx > 0 === rtl ? 1 : -1));
  };

  return (
    <section aria-labelledby="themes-title" className="th-hero al-blue">
      <div className="th-hero-text">
        <h1 id="themes-title">{c.title}</h1>
        <p>{c.subtitle}</p>
        <div className="th-hero-cta">
          <Link href="/register" className="al-btn th-btn-white">
            {c.primary}
          </Link>
          <a href="#all-themes" className="al-btn th-btn-line">
            {c.secondary}
          </a>
        </div>
      </div>

      <div role="group" aria-label={c.wall} onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
        <div className="th-wall" onTouchStart={(e) => (touch.current = e.touches[0].clientX)} onTouchEnd={(e) => swipe(e.changedTouches[0].clientX)}>
          {SHOW.map((t, i) => {
            const d = offset(i, active);
            const far = Math.abs(d);
            const style = { ...themeVars(t), "--d": rtl ? -d : d, "--far": far, zIndex: 10 - far } as CSSProperties;
            const screens = (
              <>
                <span className="th-wall-wide">
                  <ThemeArt theme={t} alt="" priority={i === 0} sizes="(min-width: 768px) 900px, 1px" />
                </span>
                <span className="th-wall-tall">
                  <ThemeArt theme={t} view="phone" alt="" priority={i === 0} sizes="(max-width: 767px) 240px, 1px" />
                </span>
              </>
            );
            return d === 0 ? (
              <Link key={t.id} href={`/themes/${t.id}`} className="th-wall-item" style={style} aria-label={t.name[lang]}>
                {screens}
              </Link>
            ) : (
              <button key={t.id} type="button" className="th-wall-item" style={style} onClick={() => go(i)} tabIndex={-1} aria-hidden data-gone={far > 2 ? "" : undefined}>
                {screens}
              </button>
            );
          })}
        </div>

        <div className="th-wall-foot">
          <button type="button" className="al-icon-btn th-round" onClick={() => go(active - 1)} aria-label={c.prev}>
            <Prev className="size-5" aria-hidden />
          </button>
          <Link href={`/themes/${theme.id}`} className="th-wall-name">
            <b>{theme.name[lang]}</b>
            <span>{theme.bestFor[lang]}</span>
          </Link>
          <button type="button" className="al-icon-btn th-round" onClick={() => go(active + 1)} aria-label={c.next}>
            <Next className="size-5" aria-hidden />
          </button>
          {!reduce && (
            <button type="button" className="al-icon-btn th-round th-round-quiet" onClick={() => setPlaying(!playing)} aria-label={playing ? c.pause : c.play}>
              {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
