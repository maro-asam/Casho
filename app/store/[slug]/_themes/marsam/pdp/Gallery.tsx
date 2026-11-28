"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { Dialog } from "radix-ui";

import { cn } from "@/lib/utils";
import { DimBadge, Handles, MS_PORTAL, Ruler, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

/** Frames follow the Studio's image ratio, so product photos fill them. */
const RATIO = { aspectRatio: "var(--store-img-ratio, 1 / 1)" };

/** The work on its artboard with a zoom: hovering magnifies the spot under
 *  the pointer, like zooming in on a canvas. */
function Loupe({ src, alt, sizes, priority, onOpen, className }: { src: string; alt: string; sizes: string; priority?: boolean; onOpen: () => void; className?: string }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={st("تكبير: {0}", alt)}
      className={cn("ms-plate ms-loupe group", className)}
      style={RATIO}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setAt({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
      }}
      onMouseLeave={() => setAt(null)}
    >
      <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className="object-cover transition-transform duration-200 ease-out" style={at ? { transform: "scale(2)", transformOrigin: `${at.x}% ${at.y}%` } : undefined} />
    </button>
  );
}

/** Desktop: the canvas — rulers on two edges, the chosen image as the
 *  selected artboard (handles, its name, a page badge), the other images as
 *  pages under it; hover zooms, a click opens the lightbox. Phones: a swipe
 *  strip with a counter and dots. */
export default function Gallery({ images, name }: { images: string[]; name: string }) {
  // Only read in handlers and the (initially closed) lightbox, so reading the DOM up front is safe.
  const [dir] = useState<"rtl" | "ltr">(() => (typeof document !== "undefined" && document.querySelector(".theme-marsam")?.getAttribute("dir") === "ltr" ? "ltr" : "rtl"));
  const railRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [page, setPage] = useState(0);
  const [light, setLight] = useState<number | null>(null);
  const multiple = images.length > 1;
  const alt = (i: number) => (i === 0 ? name : st("{0} — صورة {1}", name, i + 1));
  const go = useCallback((i: number) => setLight((i + images.length) % images.length), [images.length]);

  const onScroll = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    setActive((p) => (p === i ? p : Math.min(images.length - 1, i)));
  }, [images.length]);

  const scrollTo = (i: number) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollTo({ left: el.clientWidth * i * (dir === "rtl" ? -1 : 1), behavior: "smooth" });
  };

  useEffect(() => {
    if (light === null) return;
    const onKey = (e: KeyboardEvent) => {
      const rtl = dir === "rtl";
      if (e.key === "ArrowLeft") go(light + (rtl ? 1 : -1));
      if (e.key === "ArrowRight") go(light + (rtl ? -1 : 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [light, dir, go]);

  return (
    <>
      {/* Phones */}
      <div className="relative lg:hidden">
        <div ref={railRef} onScroll={onScroll} className="ms-rail ms-bleed" aria-roledescription="carousel" aria-label={st("صور {0}", name)}>
          {images.map((src, i) => (
            <button key={src + i} type="button" onClick={() => setLight(i)} aria-label={st("تكبير الصورة {0}", i + 1)} className="ms-plate relative w-full shrink-0 basis-full overflow-hidden" style={RATIO}>
              <Image src={src} alt={alt(i)} fill priority={i === 0} sizes="100vw" className="object-cover" />
            </button>
          ))}
        </div>
        {multiple && (
          <>
            <span className="ms-gallery-count ms-num">
              {num(active + 1)} / {num(images.length)}
            </span>
            <div className="mt-3 flex justify-center gap-1.5">
              {images.map((_, i) => (
                <button key={i} type="button" onClick={() => scrollTo(i)} aria-label={st("الصورة {0}", i + 1)} aria-current={i === active} className="ms-pip" />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Desktop */}
      <div className="ms-canvasview max-lg:hidden">
        <Ruler className="ms-canvasview-rx" />
        <Ruler vertical className="ms-canvasview-ry" />
        <div className="ms-canvasview-stage">
          <p aria-hidden className="ms-canvasview-name">
            <span>#</span>
            <span className="truncate">{name}</span>
          </p>
          <div className="ms-canvasview-frame">
            <Loupe key={images[page]} src={images[page]} alt={alt(page)} priority sizes="(max-width: 1280px) 55vw, 44rem" onOpen={() => setLight(page)} className="ms-pop" />
            <Handles />
          </div>
          {multiple && (
            <DimBadge className="ms-canvasview-dim">
              {num(page + 1)} / {num(images.length)}
            </DimBadge>
          )}
        </div>
        <div className="ms-canvasview-foot">
          {multiple ? (
            <div className="ms-pages" role="group" aria-label={st("صور {0}", name)}>
              {images.slice(0, 8).map((src, i) => (
                <button key={src + i} type="button" onClick={() => setPage(i)} aria-label={st("الصورة {0}", i + 1)} aria-current={i === page} className="ms-page">
                  <span className="ms-thumb">
                    <Image src={src} alt="" fill sizes="72px" className="object-cover" />
                  </span>
                  <span className="ms-page-n ms-num">{num(i + 1)}</span>
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <span aria-hidden className="ms-zoomchip">
            <ZoomIn className="size-3.5" />
            {st("مرّر للتكبير")}
          </span>
        </div>
      </div>

      {/* Lightbox */}
      <Dialog.Root open={light !== null} onOpenChange={(o) => !o && setLight(null)}>
        <Dialog.Portal>
          <Dialog.Content dir={dir} aria-describedby={undefined} className={cn(MS_PORTAL, "fixed inset-0 z-50 flex flex-col bg-(--ms-sheet) outline-none")}>
            <Dialog.Title className="sr-only">{st("صور {0}", name)}</Dialog.Title>
            <div className="flex h-16 shrink-0 items-center justify-between px-5">
              <span className="ms-num text-sm">
                {num((light ?? 0) + 1)} / {num(images.length)}
              </span>
              <Dialog.Close className="ms-icon -me-2" aria-label={st("إغلاق")}>
                <X />
              </Dialog.Close>
            </div>
            <div className="relative min-h-0 flex-1">
              {light !== null && <Image key={light} src={images[light]} alt={alt(light)} fill sizes="100vw" className="ms-pop object-contain" />}
              {multiple && light !== null && (
                <>
                  <button type="button" onClick={() => go(light - 1)} aria-label={st("الصورة السابقة")} className="ms-fab absolute start-4 top-1/2 size-12 -translate-y-1/2">
                    <ChevronRight className="ltr:rotate-180" />
                  </button>
                  <button type="button" onClick={() => go(light + 1)} aria-label={st("الصورة التالية")} className="ms-fab absolute end-4 top-1/2 size-12 -translate-y-1/2">
                    <ChevronLeft className="ltr:rotate-180" />
                  </button>
                </>
              )}
            </div>
            {multiple && (
              <div className="ms-rail shrink-0 justify-center gap-2 p-4">
                {images.map((src, i) => (
                  <button key={src + i} type="button" onClick={() => setLight(i)} aria-label={st("الصورة {0}", i + 1)} aria-current={i === light} className="ms-thumb w-14 shrink-0">
                    <Image src={src} alt="" fill sizes="56px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
