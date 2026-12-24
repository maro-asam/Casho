"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "../../_i18n/LanguageContext";
import { useLandingCopy } from "./copy";
import Snowfall from "@/components/seasonal/snowfall";
import "./hero-blueprint.css";

/**
 * A blueprint on brand blue: the headline on one side, and on the other the
 * merchant's business drawn as five floors of one building (online store, till,
 * stock, payments, shipping), pulled apart in isometric with a callout on each.
 *
 * The drawing is CSS 3D only (no images but the faint Casho mark behind it).
 * Everything in it is sized in `em` on a 720 × 740 sheet whose font-size is
 * 1/720 of the figure's width, so it scales as one piece. A floor's left corner
 * lands at (268, 610 − 0.848·z) on that sheet (rotateX 58° · rotateZ −45°),
 * which is where its callout points.
 */

type Floor = "store" | "pos" | "stock" | "pay" | "ship";

// Bottom to top. `z` is the floor's height on the sheet.
const FLOORS: { key: Floor; z: number }[] = [
  { key: "ship", z: 0 },
  { key: "pay", z: 135 },
  { key: "stock", z: 270 },
  { key: "pos", z: 405 },
  { key: "store", z: 540 },
];
const TOP = FLOORS[FLOORS.length - 1].z;
const ORIGIN_Y = 610;
const LIFT = Math.sin((58 * Math.PI) / 180);

const STOCK = [1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1];
const BARS = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 4, 1];

const em = (n: number) => `${n}em`;
const box = (left: number, top: number, width: number, height: number, extra?: CSSProperties): CSSProperties => ({
  left: em(left),
  top: em(top),
  width: em(width),
  height: em(height),
  ...extra,
});

/** `snow`: the Christmas snow, on while the admin's seasonal switch is. */
export default function HeroBlueprint({ snow = false }: { snow?: boolean }) {
  const c = useLandingCopy().blueprint;
  const { lang } = useLang();
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;

  return (
    <section aria-labelledby="hero-title" className="al-blue hb relative isolate overflow-hidden">
      <div aria-hidden className="hb-grid" />
      {snow && <Snowfall mode="fall" density={7000} maxFlakes={160} className="absolute inset-0 z-[1] size-full text-white" />}
      <i aria-hidden className="hb-crop is-ts" />
      <i aria-hidden className="hb-crop is-te" />
      <i aria-hidden className="hb-crop is-bs" />
      <i aria-hidden className="hb-crop is-be" />

      <div className="hb-inner">
        <div className="hb-copy">
          <Link href="/compare/shopify" className="hb-in hb-badge">
            <b>{c.badgeNew}</b>
            {c.badge}
            <Chevron aria-hidden className="size-3.5 opacity-70" strokeWidth={2.25} />
          </Link>

          <h1 id="hero-title" className="hb-title hb-rise">
            <span>{c.title[0]}</span>
            <span>{c.title[1]}</span>
            <span className="hb-dim">{c.title[2]}</span>
          </h1>

          <p className="hb-in hb-sub">{c.subtitle}</p>

          <div className="hb-in hb-actions">
            <Link href="/register" className="hb-cta">
              {c.cta}
              <Chevron aria-hidden className="hb-nudge size-4" strokeWidth={2.25} />
            </Link>
            <Link href="#pricing" className="hb-ghost">
              {c.secondary}
            </Link>
          </div>

          <p className="hb-in hb-note">{c.note}</p>
        </div>

        <figure role="img" aria-label={c.figure} className="hb-figure">
          <div aria-hidden className="hb-sheet">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG, no sizes to optimise */}
            <img src="/white-logo.svg" alt="" className="hb-mark" />

            <div className="hb-stage">
              <div className="hb-iso">
                {FLOORS.map((floor, i) => (
                  <div
                    key={floor.key}
                    className={floor.key === "store" ? "hb-plate is-top" : "hb-plate"}
                    style={{ "--z": em(floor.z), "--i": String(i) } as CSSProperties}
                  >
                    <div className="hb-edge" />
                    <div className="hb-face">
                      <FloorDrawing floor={floor.key} storeName={c.storeName} payments={c.payments} />
                    </div>
                  </div>
                ))}
                {/* Dashed posts up the left and right corners. */}
                <i className="hb-post" style={{ "--x": em(-150), "--y": em(-150), height: em(TOP) } as CSSProperties} />
                <i className="hb-post" style={{ "--x": em(150), "--y": em(150), height: em(TOP) } as CSSProperties} />
              </div>
            </div>

            {FLOORS.map((floor, i) => {
              // Rounded: the browser normalises long decimals, and hydration compares the strings.
              const y = Math.round((ORIGIN_Y - LIFT * floor.z) * 10) / 10;
              const text = c.floors[floor.key];
              return (
                <div key={floor.key} className="hb-callout" style={{ top: em(y), "--i": String(FLOORS.length - 1 - i) } as CSSProperties}>
                  <div className="hb-label">
                    <span className="hb-num">{String(FLOORS.length - i).padStart(2, "0")}</span>
                    <b>{text.name}</b>
                    <span className="hb-label-note">{text.note}</span>
                  </div>
                  <i className="hb-lead" />
                </div>
              );
            })}
          </div>
        </figure>
      </div>

      <dl className="hb-in hb-titleblock">
        {c.sheet.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** What's drawn on each floor, on a 300 × 300 plate. */
function FloorDrawing({ floor, storeName, payments }: { floor: Floor; storeName: string; payments: string[] }) {
  switch (floor) {
    case "store":
      return (
        <>
          <i className="hb-f" style={box(28, 26, 244, 14, { opacity: 0.9 })} />
          <i className="hb-d" style={box(28, 54, 244, 82, { borderRadius: em(12) })} />
          <span className="hb-t" style={{ right: em(44), top: em(74) }}>
            <span style={{ fontSize: em(24) }}>{storeName}</span>
          </span>
          {[28, 113, 198].map((left) => (
            <i key={left} className="hb-d" style={box(left, 150, 74, 56)} />
          ))}
          {[28, 113, 198].map((left) => (
            <i key={left} className="hb-f" style={box(left, 216, 50, 8, { opacity: 0.75 })} />
          ))}
          <i className="hb-f" style={box(28, 240, 244, 34, { borderRadius: em(17) })} />
        </>
      );
    case "pos":
      return (
        <>
          <span className="hb-bars" style={box(36, 36, 228, 70)}>
            {BARS.map((w, i) => (
              <i key={i} style={{ flexBasis: em(w * 1.6) }} />
            ))}
          </span>
          <span className="hb-keys" style={box(36, 124, 132, 140)}>
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <i className="hb-f" style={box(186, 124, 78, 140, { borderRadius: em(10) })} />
        </>
      );
    case "stock":
      return (
        <>
          {STOCK.map((full, i) => {
            const style = box(36 + (i % 4) * 60, 36 + Math.floor(i / 4) * 60, 48, 48, {
              borderRadius: em(8),
              opacity: full ? 0.4 + (0.6 * ((i * 7) % 5)) / 4 : 1,
            });
            return <i key={i} className={full ? "hb-f" : "hb-d"} style={style} />;
          })}
        </>
      );
    case "pay":
      return (
        <>
          {payments.map((label, i) => {
            const last = i === payments.length - 1;
            return (
              <span key={label}>
                <i className={last ? "hb-f" : "hb-d"} style={box(34, 40 + i * 58, 232, 44, { borderRadius: em(22) })} />
                <span className={last ? "hb-t is-ink" : "hb-t"} style={{ right: em(52), top: em(46 + i * 58) }}>
                  <span>{label}</span>
                </span>
              </span>
            );
          })}
        </>
      );
    case "ship":
      return (
        <>
          <i className="hb-d" style={box(40, 40, 220, 220, { borderRadius: em(110), borderStyle: "dashed", opacity: 0.55 })} />
          <i className="hb-f" style={box(58, 196, 26, 26, { borderRadius: "50%" })} />
          <i className="hb-d" style={box(212, 68, 30, 30, { borderRadius: "50%", borderWidth: em(3) })} />
          <i className="hb-d" style={box(120, 118, 64, 64, { borderRadius: em(6) })} />
          <i className="hb-f" style={box(120, 146, 64, 3, { borderRadius: 0 })} />
        </>
      );
  }
}
