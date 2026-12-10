"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { checkStoreSlugAvailability, type StoreSlugAvailabilityState } from "@/actions/auth/check-store-slug.actions";
import { cn } from "@/lib/utils";
import { useLang } from "../../_i18n/LanguageContext";
import { useLandingCopy } from "./copy";
import "./hero-name.css";

/**
 * The visitor's store name is the headline: they type it into the huge line
 * (it shrinks to fit the width), the existing `checkStoreSlugAvailability`
 * action says whether its address is free, and submitting carries it to
 * sign-up (`/register?store=…`). Until they touch it, example names type
 * themselves. The examples never show an address or "available": only a
 * name the visitor typed is checked.
 *
 * No images: the name is the largest paint, and its entrance is CSS that
 * starts before hydration.
 */

const ROOT = "casho.store";

type Check = { state: "idle" } | { state: "checking" } | { state: "done"; result: StoreSlugAvailabilityState };

export default function HeroName() {
  const c = useLandingCopy().name;
  const { lang } = useLang();
  const router = useRouter();
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;

  const sectionRef = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLLabelElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const onScreen = useRef(true);
  const [off, setOff] = useState(false);

  const [name, setName] = useState("");
  // Examples type themselves until the visitor focuses the line (and again if they leave it empty).
  const [demo, setDemo] = useState(true);
  // Tied to its list, so switching language shows the new list's first name at once.
  const [example, setExample] = useState({ list: c.examples, text: c.examples[0] });
  const [check, setCheck] = useState<Check>({ state: "idle" });
  const request = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const shown = demo ? (example.list === c.examples ? example.text : c.examples[0]) : name;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      onScreen.current = entry.isIntersecting;
      setOff(!entry.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The typewriter: hold, erase, type the next name. Waits while off screen or in a hidden tab.
  useEffect(() => {
    if (!demo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const list = c.examples;
    let i = 0;
    let n = list[0].length;
    let phase: "hold" | "erase" | "type" = "hold";
    let id = 0;
    const step = () => {
      let wait: number;
      if (!onScreen.current || document.hidden) wait = 600;
      else if (phase === "hold") {
        phase = "erase";
        wait = 60;
      } else if (phase === "erase") {
        n -= 1;
        setExample({ list, text: list[i].slice(0, n) });
        if (n > 0) wait = 45;
        else {
          i = (i + 1) % list.length;
          phase = "type";
          wait = 350;
        }
      } else {
        n += 1;
        setExample({ list, text: list[i].slice(0, n) });
        if (n < list[i].length) wait = 105;
        else {
          phase = "hold";
          wait = 2300;
        }
      }
      id = window.setTimeout(step, wait);
    };
    id = window.setTimeout(step, 2600);
    return () => window.clearTimeout(id);
  }, [demo, c.examples]);

  // Shrink the name to the width it has: measured at full size, then scaled.
  const fit = useCallback(() => {
    const field = fieldRef.current;
    const span = nameRef.current;
    if (!field || !span) return;
    field.style.removeProperty("--hn-fit");
    const room = field.clientWidth;
    const width = span.offsetWidth;
    if (width > room) field.style.setProperty("--hn-fit", (room / width).toFixed(3));
  }, []);
  useLayoutEffect(fit, [shown, fit]);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    ro.observe(el);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [fit]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function onChange(value: string) {
    setName(value);
    window.clearTimeout(timer.current);
    const id = ++request.current;
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setCheck({ state: "idle" });
      return;
    }
    setCheck({ state: "checking" });
    timer.current = window.setTimeout(async () => {
      try {
        const result = await checkStoreSlugAvailability(trimmed);
        if (request.current === id) setCheck({ state: "done", result });
      } catch {
        if (request.current === id) setCheck({ state: "idle" });
      }
    }, 450);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    router.push(trimmed ? `/register?store=${encodeURIComponent(trimmed)}` : "/register");
  }

  // What the line under the name says.
  const result = check.state === "done" ? check.result : null;
  let tone: "idle" | "checking" | "free" | "taken" = "idle";
  let label = c.prompt;
  let address: string | null = null;
  if (demo) label = c.hint;
  else if (name.trim().length < 2) label = c.prompt;
  else if (check.state === "checking") {
    tone = "checking";
    label = c.checking;
  } else if (result?.suggestedSlug) {
    tone = result.available ? "free" : "taken";
    label = result.available ? c.available : c.taken;
    address = result.suggestedSlug;
  } else if (result) label = c.invalid;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className={cn("hn relative isolate overflow-hidden bg-(--al-bg)", off && "is-off")}
    >
      <div aria-hidden className="hn-rows">
        {c.rows.map((row, r) => (
          <div key={r} className="hn-row">
            {[0, 1].map((copy) => (
              <div key={copy} className="hn-track">
                {row.map((store, k) => (
                  <span key={store} className={k % 3 === 1 ? "is-tint" : undefined}>
                    {store}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="al-container-wide hn-inner">
        <h1 id="hero-title" className="hn-title hn-rise">
          {c.title}
        </h1>

        <form className="hn-form" onSubmit={onSubmit}>
          <label ref={fieldRef} className="hn-field hn-rise">
            <span className="sr-only">{c.label}</span>
            {/* The caret sits outside the gradient span: background-clip: text would hide it. */}
            <span ref={nameRef} aria-hidden dir="auto" className="hn-show">
              <span className="hn-name">{shown}</span>
            </span>
            <input
              className="hn-input"
              dir="auto"
              value={name}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => setDemo(false)}
              onBlur={() => {
                if (!name.trim()) setDemo(true);
              }}
              maxLength={40}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-describedby="hn-status"
            />
          </label>

          {/* Announced only for the visitor's own name, not while the examples run. */}
          <p
            id="hn-status"
            role="status"
            aria-live={demo ? "off" : "polite"}
            className={cn("hn-in hn-addr", `is-${tone}`)}
          >
            <span aria-hidden className="hn-dot" />
            <span className="hn-state">{label}</span>
            {address ? (
              <bdi dir="ltr" className="hn-address">
                <b>{address}</b>.{ROOT}
              </bdi>
            ) : null}
          </p>

          <div className="hn-in hn-actions">
            <button type="submit" className="hn-submit">
              {c.cta}
              <Chevron aria-hidden className="hn-nudge size-4" strokeWidth={2.25} />
            </button>
            <Link href="#pricing" className="al-link hn-pricing">
              {c.secondary}
              <Chevron aria-hidden className="hn-nudge size-3.5" strokeWidth={2} />
            </Link>
          </div>

          <p className="hn-in hn-note">{c.note}</p>
        </form>
      </div>
    </section>
  );
}
