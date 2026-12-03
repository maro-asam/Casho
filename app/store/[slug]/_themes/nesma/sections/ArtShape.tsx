"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Shape = "wide" | "square" | "tall";

function shapeOf(imgs: HTMLImageElement[]): Shape | undefined {
  const ratios = imgs.filter((i) => i.complete && i.naturalWidth > 0).map((i) => i.naturalWidth / i.naturalHeight);
  if (ratios.length === 0) return undefined;
  const mid = ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 2)];
  return mid >= 1.35 ? "wide" : mid <= 0.85 ? "tall" : "square";
}

/** Reads the shape of the merchant's own pictures once they load — wide
 *  designed banners, or square / tall photos — and sets `data-art` so the
 *  grid gives them room (wide art gets fewer, larger columns). The pictures
 *  themselves are never cropped; this only picks the columns. */
export default function ArtShape({ className, children, ...rest }: { className?: string; children: ReactNode } & Record<`data-${string}`, string | number | undefined>) {
  const ref = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState<Shape>();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const imgs = [...el.querySelectorAll("img")];
    const read = () => setShape(shapeOf(imgs));
    read();
    imgs.forEach((i) => i.addEventListener("load", read));
    return () => imgs.forEach((i) => i.removeEventListener("load", read));
  }, []);

  return (
    <div ref={ref} className={className} data-art={shape} {...rest}>
      {children}
    </div>
  );
}
