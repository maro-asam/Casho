import type { FurnitureSpecs } from "../lib/specs";
import { st } from "@/lib/i18n/storefront";

/** The piece's measurements on a simple drawn frame — width along the front,
 *  depth along the side, height up the back — then material and warranty.
 *  Everything comes from the merchant's own «خصائص مخصصة» (lib/specs.ts);
 *  a missing measurement just isn't drawn. */
export default function SpecCard({ specs }: { specs: FurnitureSpecs }) {
  const { width, depth, height } = specs.dims;
  const rows = [
    width && { label: st("العرض"), value: width },
    depth && { label: st("العمق"), value: depth },
    height && { label: st("الارتفاع الكلي"), value: height },
    specs.material && { label: st("الخامة"), value: specs.material },
    specs.warranty && { label: st("الضمان"), value: specs.warranty },
  ].filter(Boolean) as { label: string; value: string }[];
  const drawn = Boolean(width || depth || height);

  return (
    <section aria-label={st("مقاسات القطعة")} className="bt-spec">
      {drawn && (
        <svg aria-hidden viewBox="-8 30 244 118" className="bt-spec-draw">
          {/* A plain block in two-point view: front, side, top */}
          <path className="bt-spec-solid" d="M40 58 L140 58 L140 112 L40 112 Z" />
          <path className="bt-spec-solid bt-spec-side" d="M140 58 L176 40 L176 94 L140 112 Z" />
          <path className="bt-spec-solid bt-spec-top" d="M40 58 L76 40 L176 40 L140 58 Z" />
          {width && (
            <g className="bt-spec-dim">
              <path d="M40 124 H140 M40 120 V128 M140 120 V128" />
              <text x="90" y="140">{width}</text>
            </g>
          )}
          {depth && (
            <g className="bt-spec-dim">
              <path d="M150 118 L186 100 M148 114 L152 122 M184 96 L188 104" />
              <text x="200" y="128">{depth}</text>
            </g>
          )}
          {height && (
            <g className="bt-spec-dim">
              <path d="M26 58 V112 M22 58 H30 M22 112 H30" />
              <text x="12" y="85" transform="rotate(-90 12 85)">{height}</text>
            </g>
          )}
        </svg>
      )}
      <dl className="bt-spec-rows">
        {rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
