"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

import { st } from "@/lib/i18n/storefront";

/** The product's code (SKU), stamped like a part number; tap to copy. */
export default function PartNumber({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1600);
    } catch {}
  };
  return (
    <button type="button" onClick={copy} className="ws-partno" aria-label={st("انسخ كود المنتج {0}", code)}>
      <span>{st("كود")}</span>
      <bdi dir="ltr">{code}</bdi>
      {done ? <Check aria-hidden /> : <Copy aria-hidden />}
    </button>
  );
}
