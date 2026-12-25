"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

import { st } from "@/lib/i18n/storefront";

/** A round button in the bottom corner, shown once the page is scrolled two
 *  screens down; it lifts over the product page's buy bar. Smooth unless the
 *  shopper asked for reduced motion. */
export default function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 2);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <button
      type="button"
      aria-label={st("لفوق")}
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      data-show={show}
      className="cl-totop"
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
    >
      <ArrowUp aria-hidden />
    </button>
  );
}
