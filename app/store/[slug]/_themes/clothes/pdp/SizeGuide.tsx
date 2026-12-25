"use client";

import { useState } from "react";
import { Ruler, X } from "lucide-react";
import { Dialog } from "radix-ui";

import { cn } from "@/lib/utils";
import { chartRows, footLength, sizeGuideKind, toLatinDigits, type Fit } from "../lib/clothes";
import { CL_PORTAL, num } from "../ui";
import SizeFinderForm from "./SizeFinderForm";
import { st } from "@/lib/i18n/storefront";

const range = ([a, b]: readonly [number, number]) => `${num(a)}–${num(b)}`;

function ClothingGuide({ sizes }: { sizes: string[] }) {
  const [fit, setFit] = useState<Fit>("women");
  const rows = chartRows(fit, sizes);
  const hips = fit === "women";
  return (
    <div className="space-y-8">
      <div role="radiogroup" aria-label={st("المقاسات")} className="cl-seg">
        {(["women", "men"] as const).map((f) => (
          <button key={f} type="button" role="radio" aria-checked={fit === f} onClick={() => setFit(f)} className="cl-seg-btn">
            {f === "women" ? st("حريمي") : st("رجالي")}
          </button>
        ))}
      </div>

      <section aria-labelledby="cl-fit-title" className="space-y-4">
        <h3 id="cl-fit-title" className="cl-h4">
          {st("اعرف مقاسك")}
        </h3>
        <SizeFinderForm sizes={sizes} fit={fit} onFit={setFit} compact />
      </section>

      <section aria-labelledby="cl-chart-title" className="space-y-3">
        <h3 id="cl-chart-title" className="cl-h4">
          {st("جدول المقاسات (سم)")}
        </h3>
        <div className="cl-table-wrap">
          <table className="cl-table">
            <thead>
              <tr>
                <th scope="col">{st("المقاس")}</th>
                <th scope="col">{st("الصدر")}</th>
                <th scope="col">{st("الوسط")}</th>
                {hips && <th scope="col">{st("الأرداف")}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.size}>
                  <th scope="row" dir="ltr">
                    {r.size}
                  </th>
                  <td className="cl-num">{range(r.chest)}</td>
                  <td className="cl-num">{range(r.waist)}</td>
                  {hips && <td className="cl-num">{r.hips ? range(r.hips) : "—"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-6 text-(--cl-ink-3)">{st("مقاسات الجسم مش القطعة نفسها. الموديلات الواسعة (Oversize) بتلبس أوسع بمقاس.")}</p>
      </section>

      <section aria-labelledby="cl-measure-title" className="space-y-3">
        <h3 id="cl-measure-title" className="cl-h4">
          {st("إزاي تاخد مقاساتك")}
        </h3>
        <ol className="cl-steps">
          <li>
            <strong>{st("الصدر:")}</strong> {st("لفّ المازورة حوالين أعرض حتة في الصدر، تحت الباط، وخليها مستوية.")}
          </li>
          <li>
            <strong>{st("الوسط:")}</strong> {st("قيس عند أضيق حتة في الوسط، فوق السُرّة بشوية.")}
          </li>
          {hips && (
            <li>
              <strong>{st("الأرداف:")}</strong> {st("قيس عند أعرض حتة في الأرداف والرجلين مضمومين.")}
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}

function ShoeGuide({ sizes }: { sizes: string[] }) {
  const list = [...new Set(sizes.map((s) => Number(toLatinDigits(s).trim())))].filter(Number.isFinite).sort((a, b) => a - b);
  return (
    <div className="space-y-8">
      <section aria-labelledby="cl-shoe-title" className="space-y-3">
        <h3 id="cl-shoe-title" className="cl-h4">
          {st("طول القدم لكل مقاس")}
        </h3>
        <div className="cl-table-wrap">
          <table className="cl-table">
            <thead>
              <tr>
                <th scope="col">{st("المقاس الأوروبي")}</th>
                <th scope="col">{st("طول القدم (سم)")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((n) => (
                <tr key={n}>
                  <th scope="row" className="cl-num">
                    {num(n)}
                  </th>
                  <td className="cl-num">{num(footLength(n))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="cl-foot-title" className="space-y-3">
        <h3 id="cl-foot-title" className="cl-h4">
          {st("إزاي تقيس رجلك")}
        </h3>
        <ol className="cl-steps">
          <li>{st("اقف على ورقة وكعبك لازق في الحيطة، وعلّم عند أطول صباع.")}</li>
          <li>{st("قيس من الحيطة للعلامة بالسنتيمتر — بالليل أحسن، الرجل بتكون أكبر شوية.")}</li>
          <li>{st("اختار المقاس اللي طوله أكبر من مقاسك أو قده. لو بين مقاسين خد الأكبر.")}</li>
        </ol>
      </section>
    </div>
  );
}

/** The size guide, shown only where it fits the piece: letter sizes get the
 *  clothing chart (women / men, just the rows the piece comes in), the finder
 *  and how to measure; EU numbers on shoes get foot lengths. */
export default function SizeGuide({ sizes, names }: { sizes: string[]; names: (string | null | undefined)[] }) {
  // Only used by the (initially closed) sheet, so reading the DOM up front is safe.
  const [dir] = useState<"rtl" | "ltr">(() => (typeof document !== "undefined" && document.querySelector(".theme-clothes")?.getAttribute("dir") === "ltr" ? "ltr" : "rtl"));
  const kind = sizeGuideKind(sizes, names);
  if (!kind) return null;

  return (
    <Dialog.Root>
      <Dialog.Trigger className="cl-sizelink">
        <Ruler aria-hidden />
        <span className="cl-underline">{st("دليل المقاسات")}</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={cn(CL_PORTAL, "cl-scrim fixed inset-0 z-50")} />
        <Dialog.Content dir={dir} aria-describedby={undefined} className={cn(CL_PORTAL, "cl-drawer fixed inset-y-0 end-0 z-50 flex w-[min(100vw,30rem)] flex-col bg-(--cl-sheet) outline-none")}>
          <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-(--cl-line) px-6">
            <Dialog.Title className="cl-h4">{st("دليل المقاسات")}</Dialog.Title>
            <Dialog.Close className="cl-icon -me-2" aria-label={st("إغلاق")}>
              <X />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-7">{kind === "letters" ? <ClothingGuide sizes={sizes} /> : <ShoeGuide sizes={sizes} />}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
