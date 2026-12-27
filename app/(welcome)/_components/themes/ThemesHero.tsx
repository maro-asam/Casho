"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Palette } from "lucide-react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { useLang } from "../../_i18n/LanguageContext";
import { THEME_CATALOG, catalogTheme, type CatalogTheme } from "@/lib/themes-catalog/catalog";
import { useThemesCopy } from "./copy";

const EASE = [0.16, 1, 0.3, 1] as const;

// The themes the stage changes through: the ones with real screenshots.
const SHOW = ["warsha", "clothes", "beit", "qirat", "waraq"].map((id) => catalogTheme(id)).filter((t): t is CatalogTheme => !!t && !!t.shot);

// Scroll map (0 → 1 while the stage is pinned): the screen rises and comes
// forward until INTRO, then one theme per step, cross-fading at each edge.
const INTRO = 0.26;
const STEP = (1 - INTRO) / SHOW.length;
const edge = (k: number) => INTRO + k * STEP;
const FADE = 0.035;
// Each cross-fade blends the two themes' colors: [0, e1-F, e1+F, …, 1].
const GLOW_STOPS = [0, ...SHOW.slice(1).flatMap((_, k) => [edge(k + 1) - FADE, edge(k + 1) + FADE]), 1];
const GLOW_COLORS = SHOW.flatMap((t) => [t.colors.accent, t.colors.accent]);

/**
 * Dark launch hero, pinned while the reader scrolls through it: the claim
 * steps back, a store screen tilts up and comes forward, then the same store
 * changes theme in front of them — the light behind it takes each theme's
 * color and a phone follows along. Reduce Motion and short screens get a
 * plain hero with the first theme.
 */
export default function ThemesHero() {
  const c = useThemesCopy().hero;
  const { lang } = useLang();
  const reduce = !!useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const span = rect.height - stage.offsetHeight;
      progress.set(span > 1 ? Math.min(1, Math.max(0, -rect.top / span)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [progress]);

  useMotionValueEvent(progress, "change", (v) => {
    const i = v < edge(1) ? 0 : Math.min(SHOW.length - 1, Math.floor((v - INTRO) / STEP));
    setActive((prev) => (prev === i ? prev : i));
  });

  // The claim steps back as the screen comes forward.
  const textOpacity = useTransform(progress, [0, INTRO * 0.8], [1, 0]);
  const textY = useTransform(progress, [0, INTRO], [0, -80]);
  const textVisibility = useTransform(progress, (v) => (v > INTRO * 0.82 ? "hidden" : "visible"));

  // The screen: tilted back and low on the stage, then flat, centered, larger.
  const deviceY = useTransform(progress, [0, INTRO], ["38svh", "0svh"]);
  const deviceRotate = useTransform(progress, [0, INTRO], [28, 0]);
  const deviceScale = useTransform(progress, [0, INTRO], [0.82, 1]);
  const phoneX = useTransform(progress, [INTRO * 0.6, INTRO + 0.05], ["-40%", "0%"]);
  const phoneOpacity = useTransform(progress, [INTRO * 0.6, INTRO + 0.05], [0, 1]);
  const labelOpacity = useTransform(progress, [INTRO * 0.8, INTRO + 0.04], [0, 1]);
  const closerOpacity = useTransform(progress, [0.9, 0.98], [0, 1]);

  // The light behind the stage takes the theme's color.
  const glow = useTransform(progress, GLOW_STOPS, GLOW_COLORS);

  const enter = (delay: number) => ({
    initial: { opacity: 0, y: 28, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: reduce ? { duration: 0 } : { duration: 1.1, delay, ease: EASE },
  });

  const current = SHOW[active] ?? SHOW[0];

  return (
    <section ref={sectionRef} aria-labelledby="themes-hero-title" className="al-dark th-x relative h-[340svh] motion-reduce:h-auto [@media(max-height:559px)]:h-auto">
      <div ref={stageRef} className="th-x-stage sticky top-0 isolate h-svh min-h-[600px] overflow-hidden">
        <motion.div aria-hidden className="th-x-glow" style={{ ["--th-glow" as string]: glow }} />
        <div aria-hidden className="th-x-grid" />

        {/* The claim */}
        <motion.div style={{ opacity: textOpacity, y: textY, visibility: textVisibility }} className="al-container-wide relative z-10 pt-[clamp(104px,15svh,150px)] text-center">
          <motion.p {...enter(0.1)} className="al-eyebrow inline-flex items-center gap-2 text-(--al-text)">
            <Palette className="size-[18px] text-[#5c8aff]" strokeWidth={2} aria-hidden />
            {c.eyebrow}
          </motion.p>
          <h1 id="themes-hero-title" className="al-hero-title mx-auto mt-4 text-balance">
            <motion.span {...enter(0.25)} className="block">
              {c.title}
            </motion.span>
            <motion.span {...enter(0.4)} className="al-gradient-text block pb-[0.08em]">
              {c.accent}
            </motion.span>
          </h1>
          <motion.p {...enter(0.55)} className="al-subhead mx-auto mt-5 max-w-[620px] text-pretty">
            {c.subtitle}
          </motion.p>
          <motion.div {...enter(0.7)} className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <Link href="/register" className="al-btn al-btn-filled">
              {c.primary}
            </Link>
            <a href="#all-themes" className="al-link">
              {c.secondary}
              <ChevronDown className="size-4" strokeWidth={2} />
            </a>
          </motion.div>
        </motion.div>

        {/* The stage: one store, changing theme */}
        <div className="th-x-scene" aria-hidden={false}>
          <motion.div className="th-x-device" style={reduce ? undefined : { y: deviceY, rotateX: deviceRotate, scale: deviceScale }}>
            <div className="th-browser th-x-browser">
              <div className="th-browser-bar" aria-hidden>
                <span />
                <span />
                <span />
                <em className="th-x-url" dir="ltr">
                  {current.demo}.casho.store
                </em>
              </div>
              <div className="th-browser-screen">
                {SHOW.map((t, k) => (
                  <Screen key={t.id} theme={t} index={k} progress={progress} view="desktop" alt={t.name[lang]} />
                ))}
              </div>
            </div>

            <motion.div className="th-x-phone" style={reduce ? undefined : { x: phoneX, opacity: phoneOpacity }}>
              <div className="th-phone">
                <div className="th-phone-screen">
                  {SHOW.map((t, k) => (
                    <Screen key={t.id} theme={t} index={k} progress={progress} view="mobile" alt="" />
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Which theme this is */}
          <motion.div className="th-x-label" style={reduce ? undefined : { opacity: labelOpacity }}>
            <span className="th-x-count" dir="ltr">
              {String(active + 1).padStart(2, "0")} / {String(SHOW.length).padStart(2, "0")}
            </span>
            <Link href={`/themes/${current.id}`} className="th-x-name" key={current.id}>
              <span className="th-dot" style={{ background: current.colors.accent }} aria-hidden />
              {current.name[lang]}
              <span className="th-x-tag">{current.bestFor[lang]}</span>
            </Link>
            <span className="th-x-bars" aria-hidden>
              {SHOW.map((t, k) => (
                <i key={t.id} data-on={k === active ? "" : undefined} />
              ))}
            </span>
          </motion.div>
        </div>

        <motion.p style={{ opacity: closerOpacity }} className="th-x-closer motion-reduce:hidden [@media(max-height:559px)]:hidden">
          {lang === "ar" ? `${THEME_CATALOG.length} ثيم. اختار بتاعك.` : `${THEME_CATALOG.length} themes. Pick yours.`}
        </motion.p>
      </div>
    </section>
  );
}

/** One theme's screenshot, shown while its step is on. */
function Screen({ theme, index, progress, view, alt }: { theme: CatalogTheme; index: number; progress: MotionValue<number>; view: "desktop" | "mobile"; alt: string }) {
  const last = index === SHOW.length - 1;
  const input = index === 0 ? [0, edge(1) - FADE, edge(1) + FADE, 1] : last ? [0, edge(index) - FADE, edge(index) + FADE, 1] : [0, edge(index) - FADE, edge(index) + FADE, edge(index + 1) - FADE, edge(index + 1) + FADE, 1];
  const output = index === 0 ? [1, 1, 0, 0] : last ? [0, 0, 1, 1] : [0, 0, 1, 1, 0, 0];
  const opacity = useTransform(progress, input, output);
  const scale = useTransform(progress, input, output.map((o) => (o ? 1 : 1.04)));
  return (
    <motion.div className="absolute inset-0" style={{ opacity, scale }}>
      <Image
        src={`/themes/${theme.id}-${view}.webp`}
        alt={alt}
        fill
        sizes={view === "desktop" ? "(min-width: 1024px) 64vw, 92vw" : "220px"}
        className="object-cover object-top"
        priority={index === 0}
      />
    </motion.div>
  );
}
