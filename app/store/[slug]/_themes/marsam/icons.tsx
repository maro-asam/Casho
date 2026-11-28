// Marsam's own glyphs: the design tool's pointer, a pen nib in a frame (the
// stand-in for a missing image) and a file with its extension. Drawn on the
// same 24px grid and stroke as lucide, so they sit beside its icons.

import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Glyph({ children, ...p }: P & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
      {children}
    </svg>
  );
}

/** A pen nib inside a frame's corner marks — "a design goes here". */
export function NibIcon(p: P) {
  return (
    <Glyph {...p}>
      <path d="M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4" />
      <path d="M12 6.5 15.5 13 12 17.5 8.5 13Z" />
      <path d="M12 6.5v6.2" />
      <circle cx="12" cy="13.2" r="0.9" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

/** The multiplayer pointer: a filled arrow with a light rim. */
export function Pointer({ className, color }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} style={color ? { color } : undefined}>
      <path d="M4.2 2.6 19.6 10a.6.6 0 0 1-.05 1.1l-6.3 2.2a1 1 0 0 0-.6.58l-2.5 6.1a.6.6 0 0 1-1.12-.04L3.4 3.4a.6.6 0 0 1 .8-.8Z" fill="currentColor" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
    </svg>
  );
}

/** A page with a folded corner and its extension on it ("AI", "PDF"). */
export function FileGlyph({ ext, className }: { ext: string; className?: string }) {
  return (
    <span className={className} data-ext={ext.toLowerCase()}>
      <svg viewBox="0 0 24 28" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round">
        <path d="M4 2.5h10.5L20 8v17.5H4Z" />
        <path d="M14.5 2.5V8H20" />
      </svg>
      <b>{ext}</b>
    </span>
  );
}

/** An anchor point with its two bezier handles — the pen tool's mark. */
export function AnchorGlyph(p: P) {
  return (
    <Glyph {...p}>
      <path d="M3 15c3-7 15-7 18 0" />
      <path d="M5 9h14" strokeDasharray="0" />
      <circle cx="5" cy="9" r="1.6" />
      <circle cx="19" cy="9" r="1.6" />
      <rect x="10.2" y="7.2" width="3.6" height="3.6" fill="currentColor" stroke="none" />
    </Glyph>
  );
}
