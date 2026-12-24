"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Falling snow on a canvas that fills its (positioned) parent.
 *
 * - `fall`: dots drift down and wrap around — the landing hero.
 * - `pile`: dots drift down and settle on a rounded card's top edge, building
 *   a soft snow cap. The canvas's bottom `cornerRadius` px overlap the card, so
 *   the cap follows the card's corners and thins out down them.
 *
 * Flakes take the element's text colour (`currentColor`); the cap is white
 * with a shadow from `--snow-shadow`. Nothing renders for reduced motion, and
 * the loop sleeps while the canvas is off screen or the tab is hidden.
 */
type Props = {
  mode: "fall" | "pile";
  className?: string;
  /** px² of canvas per flake: lower is denser. */
  density?: number;
  maxFlakes?: number;
  /** pile: tallest the cap may get, in px. */
  maxPile?: number;
  /** pile: radius of the card under it, in px. */
  cornerRadius?: number;
};

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; freq: number; a: number };

const COL = 3; // pile column width, px

export default function Snowfall({ mode, className, density = 9000, maxFlakes = 140, maxPile = 16, cornerRadius = 22 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [motionOk, setMotionOk] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotionOk(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!motionOk || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let pile = new Float32Array(0);
    let color = "#fff";
    let shadow = "rgba(0,0,0,0.15)";

    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const spawn = (anywhere: boolean): Flake => ({
      x: rand(0, w),
      y: anywhere ? rand(-h, h) : rand(-24, -4),
      r: rand(0.8, 2.3),
      vy: rand(18, 46), // px / s
      sway: rand(4, 16),
      phase: rand(0, Math.PI * 2),
      freq: rand(0.4, 1.2),
      a: rand(0.45, 0.95),
    });
    const readColors = () => {
      const cs = getComputedStyle(canvas);
      color = cs.color || color;
      shadow = cs.getPropertyValue("--snow-shadow").trim() || shadow;
    };
    // The card's top edge inside the canvas: flat, curving down at its corners.
    const baseAt = (x: number) => {
      const r = cornerRadius;
      const edge = Math.min(Math.max(0, x), Math.max(0, w - x));
      const drop = edge < r ? r - Math.sqrt(Math.max(0, r * r - (r - edge) ** 2)) : 0;
      return h - r + drop;
    };
    const capAt = (x: number) => {
      const edge = Math.min(x, w - x);
      const t = Math.min(1, Math.max(0, (edge - cornerRadius * 0.25) / (cornerRadius * 1.25)));
      return maxPile * t * t * (3 - 2 * t);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(maxFlakes, Math.max(8, Math.round((w * h) / density)));
      flakes = Array.from({ length: n }, () => spawn(true));
      if (mode === "pile") {
        const next = new Float32Array(Math.ceil(w / COL) + 1);
        next.set(pile.subarray(0, Math.min(pile.length, next.length)));
        pile = next;
      }
      readColors();
    };

    const settle = (f: Flake) => {
      const i = Math.min(pile.length - 1, Math.max(0, Math.floor(f.x / COL)));
      const add = f.r * 2.2;
      // Spread over the column and its neighbours, never past the cap.
      for (const [j, share] of [[i - 1, 0.25], [i, 0.5], [i + 1, 0.25]] as const) {
        if (j < 0 || j >= pile.length) continue;
        pile[j] = Math.min(capAt(j * COL + COL / 2), pile[j] + add * share);
      }
      // Let steep steps slide sideways, so it reads as snow, not spikes.
      for (let k = Math.max(1, i - 6); k < Math.min(pile.length - 1, i + 7); k++) {
        const d = pile[k] - pile[k + 1];
        if (Math.abs(d) > 1.2) {
          const move = (d - Math.sign(d) * 1.2) / 2;
          pile[k] -= move;
          pile[k + 1] = Math.min(capAt((k + 1) * COL), pile[k + 1] + move);
        }
      }
    };

    const drawPile = () => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, baseAt(0));
      // Through the midpoints, so the cap reads soft rather than jagged.
      const top = (i: number) => baseAt(Math.min(w, i * COL)) - (pile[i - 1] + 2 * pile[i] + pile[i + 1] || 4 * pile[i]) / 4;
      for (let i = 1; i < pile.length - 1; i++) {
        const x = Math.min(w, i * COL);
        ctx.quadraticCurveTo(x, top(i), Math.min(w, x + COL / 2), (top(i) + top(i + 1)) / 2);
      }
      ctx.lineTo(w, baseAt(w));
      for (let x = w; x >= 0; x -= COL) ctx.lineTo(x, baseAt(x));
      ctx.closePath();
      ctx.shadowColor = shadow;
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = -1;
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    };

    let raf = 0;
    let last = 0;
    let frames = 0;
    let onScreen = true;
    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (++frames % 90 === 0) readColors();
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      const t = now / 1000;
      for (let n = 0; n < flakes.length; n++) {
        const f = flakes[n];
        f.y += f.vy * dt;
        const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
        if (mode === "pile") {
          const i = Math.floor(x / COL);
          const ground = baseAt(x) - (i >= 0 && i < pile.length ? pile[i] : 0);
          if (f.y + f.r >= ground) {
            if (x >= 0 && x <= w) settle({ ...f, x });
            flakes[n] = spawn(false);
            continue;
          }
        } else if (f.y - f.r > h) {
          flakes[n] = spawn(false);
          continue;
        }
        ctx.globalAlpha = f.a * Math.min(1, (f.y + 24) / 40);
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (mode === "pile") drawPile();
      schedule();
    };
    const schedule = () => {
      if (!raf && onScreen && document.visibilityState === "visible") raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      last = 0;
      schedule();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) wake();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", wake);
    wake();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [motionOk, mode, density, maxFlakes, maxPile, cornerRadius]);

  if (!motionOk) return null;
  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none block", className)} />;
}
