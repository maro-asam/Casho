import Link from "next/link";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { Band, Cursor, SectionHead, Wrap, btn, delay, num2 } from "../ui";
import { st } from "@/lib/i18n/storefront";

export type ProcessKind = "service" | "download" | "product";

/** The steps a customer goes through, in the store's own terms. */
function stepsFor(kind: ProcessKind) {
  if (kind === "service")
    return [
      { title: st("اختار الخدمة"), note: st("شوف الأعمال والباقات، واختار اللي يناسب مشروعك.") },
      { title: st("ابعت فكرتك"), note: st("اسم البراند وفكرة سريعة مع الطلب، ونكمّل التفاصيل واتساب.") },
      { title: st("مقترحات وتعديلات"), note: st("نوريك اتجاهات، تختار واحد، ونظبطه لحد ما تبقى راضي.") },
      { title: st("استلم ملفاتك"), note: st("الملفات النهائية بكل الصيغ، جاهزة للطباعة والنشر.") },
    ];
  if (kind === "download")
    return [
      { title: st("اختار الملف"), note: st("قوالب وملفات جاهزة، بتشوف تفاصيل كل واحد قبل ما تشتري.") },
      { title: st("اطلب وادفع"), note: st("خطوة واحدة، والدفع بالطريقة اللي تريحك.") },
      { title: st("حمّل فورًا"), note: st("الملف بيفتحلك على صفحة طلبك أول ما الدفع يتأكد.") },
      { title: st("استخدمه"), note: st("عدّل عليه وانشره، ولو احتجت مساعدة كلّمنا.") },
    ];
  return [
    { title: st("اختار"), note: st("تصفح المنتجات وشوف تفاصيل كل واحد.") },
    { title: st("اطلب"), note: st("أضف للسلة وأكّد طلبك في خطوة واحدة.") },
    { title: st("بنجهّز"), note: st("بنراجع طلبك ونأكد معاك قبل الشحن.") },
    { title: st("يوصلك"), note: st("طلبك يوصلك لحد بابك، وتقدر تتابعه.") },
  ];
}

/** How it works, drawn with the pen tool: a bezier path runs through four
 *  anchor points — one per step — with their handles showing, the path draws
 *  itself as the section scrolls in, and a collaborator's pointer hops from
 *  step to step. Phones get the same steps down a vertical path. */
export default function Process({ kind, storeSlug, whatsappHref }: { kind: ProcessKind; storeSlug: string; whatsappHref: string | null }) {
  const steps = stepsFor(kind);
  return (
    <Band className="ms-section ms-proc">
      <Wrap>
        <SectionHead
          kicker={st("خطوات الشغل")}
          index={4}
          title={kind === "service" ? st("من الفكرة للملف النهائي") : kind === "download" ? st("من الاختيار للتحميل") : st("من الطلب لحد بابك")}
          note={kind === "service" ? st("أربع خطوات واضحة، وإنت معانا في كل واحدة.") : undefined}
        />
        <div className="ms-proc-board">
          <svg className="ms-proc-svg" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden>
            <path className="ms-proc-path" pathLength={1} d="M125 70 C 210 70, 290 150, 375 150 S 540 70, 625 70 S 790 150, 875 150" />
            <path className="ms-proc-handles" d="M60 70 L190 70 M310 150 L440 150 M560 70 L690 70 M810 150 L940 150" />
          </svg>
          <Cursor name={st("أنت")} tone="pink" className="ms-proc-cursor" />
          <ol className="ms-proc-steps">
            {steps.map((s, i) => (
              <li key={i} className="ms-proc-step ms-reveal" style={delay(i)} data-i={i}>
                <span className="ms-proc-node" aria-hidden>
                  <i className="ms-proc-knob" />
                  <i className="ms-proc-anchor" />
                  <i className="ms-proc-knob" />
                </span>
                <span className="ms-proc-n ms-mono">{num2(i + 1)}</span>
                <h3 className="ms-h3 mt-2">{s.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-7 text-(--ms-ink-2)">{s.note}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="ms-proc-cta">
          <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ size: "lg" })}>
            {kind === "service" ? st("ابدأ مشروعك") : st("ابدأ التسوق")}
          </Link>
          {whatsappHref && kind === "service" && (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={btn({ size: "lg", variant: "outline" })}>
              {st("اسألنا الأول")}
            </a>
          )}
        </div>
      </Wrap>
    </Band>
  );
}
