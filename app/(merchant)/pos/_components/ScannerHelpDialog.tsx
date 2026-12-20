"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, ScanBarcode, XCircle } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FindProductByBarcodeAction } from "@/actions/pos/pos.actions";
import { scanCandidates } from "@/lib/pos/barcode";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { egp } from "./pos-format";
import { Tile } from "./pos-ui";

type Probe = { code: string; read: string; product: { name: string; price: number; stock: number } | null } | { code: string; error: true };

/**
 * How to connect a barcode scanner, with a box to try it: scan a product and see
 * what the POS read and which product it found. The same steps are in
 * docs/pos/barcode-scanner.md.
 */
export default function ScannerHelpDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [value, setValue] = useState("");
  const [probe, setProbe] = useState<Probe | null>(null);
  const [pending, start] = useTransition();

  const test = () => {
    const code = value.trim();
    if (!code) return;
    setValue("");
    start(async () => {
      try {
        const product = await FindProductByBarcodeAction(code);
        const candidates = scanCandidates(code);
        setProbe({
          code,
          read: candidates[candidates.length - 1] ?? code,
          product: product ? { name: product.name, price: Math.round(product.price * 100), stock: product.stock } : null,
        });
      } catch {
        setProbe({ code, error: true });
      }
    });
  };

  const steps = [
    tr("وصّل القارئ في أي منفذ USB، أو اعمله Pair بالبلوتوث زي أي كيبورد. مش محتاج برنامج ولا تعريف."),
    tr("القارئ لازم يبعت Enter بعد الكود. ده الإعداد الافتراضي في أغلب القرّايات؛ لو مش بيبعته، امسح باركود «Add CR / Enter suffix» من الكتالوج اللي جاي مع القارئ."),
    tr("سجّل باركود كل منتج: صفحة المنتج ← خانة «الباركود» (تقدر تمسحه جوه الخانة نفسها). الـ SKU بيتقري برضه."),
    tr("افتح وردية وامسح المنتج: بيدخل الفاتورة على طول، حتى لو مش واقف في خانة البحث. لو مسحته تاني الكمية بتزيد."),
  ];

  const tips = [
    tr("لغة الكيبورد عربي؟ عادي — الكاشير بيقرا الكود صح بالعربي والإنجليزي."),
    tr("كل منتج لازم يكون له باركود مختلف. المنتجات المستوردة من Shopify أو WooCommerce بتتقري بباركود الـ variant بتاعها."),
    tr("كل إيصال مطبوع عليه باركود رقم الفاتورة: في المرتجعات امسحه بدل ما تكتب الرقم."),
    tr("على التابلت أو الموبايل: استخدم قارئ بلوتوث في وضع HID (كيبورد). كاميرا الموبايل مش بتشتغل كقارئ."),
    tr("بعد كل بيعة اضغط «فاتورة جديدة» (أو Enter) قبل ما تمسح منتجات العميل اللي بعده."),
  ];

  const problems = [
    [tr("الكود بيتكتب في خانة تانية"), tr("دوس في أي حتة فاضية برّه الخانات أو اضغط Esc، وبعدين امسح.")],
    [tr("«مفيش منتج بالكود»"), tr("جرّبه في الخانة تحت: لو اتقرى صح، يبقى الكود مش متسجل على المنتج أو المنتج متوقف.")],
    [tr("حروف ناقصة أو غلط"), tr("قلّل سرعة الإرسال (Transmit speed) أو خلّي لغة القارئ US من الكتالوج بتاعه.")],
    [tr("مفيش أي رد فعل"), tr("افتح Notepad وامسح: لو مكتبش حاجة، يبقى القارئ نفسه مش متوصل أو محتاج شحن.")],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="apple-ui max-h-[94vh] max-w-lg gap-0 overflow-y-auto bg-background p-0 text-foreground" dir={tdir()}>
        <DialogHeader className="items-center gap-1.5 px-6 pt-7 pb-4 text-center sm:text-center">
          <Tile icon={ScanBarcode} tint="bg-primary" size="md" />
          <DialogTitle className="pt-1">{tr("ربط قارئ الباركود")}</DialogTitle>
          <DialogDescription className="text-[13px]">{tr("أي قارئ USB أو بلوتوث بيشتغل مع الكاشير في دقيقة.")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-4 pb-5 text-[14px] leading-6">
          <ol className="space-y-2 rounded-[14px] bg-card p-4">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground tabular-nums">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          {/* Try it */}
          <div className="space-y-2 rounded-[14px] bg-card p-4">
            <label htmlFor="scanner-test" className="text-[15px] font-semibold">
              {tr("جرّب القارئ هنا")}
            </label>
            <input
              id="scanner-test"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  test();
                }
              }}
              placeholder={tr("دوس هنا وامسح أي منتج")}
              autoComplete="off"
              dir="ltr"
              className="h-11 w-full rounded-[10px] bg-(--fill-3) px-3 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
            {pending && (
              <p className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> {tr("بندوّر…")}
              </p>
            )}
            {!pending && probe && "error" in probe && (
              <p className="flex items-center gap-2 text-(--sys-red)">
                <XCircle className="size-4 shrink-0" /> {tr("مقدرناش ندوّر — اتأكد من النت")}
              </p>
            )}
            {!pending && probe && !("error" in probe) && (
              <div className="space-y-1">
                <p className="text-muted-foreground">
                  {tr("الكود اللي اتقرى:")}{" "}
                  <span dir="ltr" className="font-mono text-foreground">
                    {probe.read}
                  </span>
                </p>
                {probe.product ? (
                  <p className="flex items-center gap-2 text-(--sys-green)">
                    <CheckCircle2 className="size-4 shrink-0" />
                    {tr("{0} · {1} · {2} متاح في الفرع", probe.product.name, egp(probe.product.price), probe.product.stock)}
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-(--sys-orange)">
                    <XCircle className="size-4 shrink-0" />
                    {tr("القارئ شغال، بس مفيش منتج متسجل بالكود ده — ضيفه في خانة «الباركود» في صفحة المنتج.")}
                  </p>
                )}
              </div>
            )}
          </div>

          <ul className="list-disc space-y-1.5 ps-5 text-muted-foreground">
            {tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>

          <div className="space-y-2">
            <p className="px-1 text-[13px] font-semibold text-muted-foreground">{tr("لو حاجة مش ماشية")}</p>
            <dl className="apple-rows overflow-hidden rounded-[14px] bg-card [--row-inset:16px]">
              {problems.map(([q, a]) => (
                <div key={q} className="px-4 py-2.5">
                  <dt className="font-medium">{q}</dt>
                  <dd className="text-muted-foreground">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
