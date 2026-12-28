import type { Metadata } from "next";
import Link from "next/link";
import { Barcode, Clock, CreditCard, GitBranch, PauseCircle, Receipt, RefreshCw, Undo2, Users } from "lucide-react";
import FinalCTA from "../_components/apple/FinalCTA";
import { FaqSection, PageHero, RelatedLinks, StepsSection, TileSection, type Tile } from "../_components/seo/parts";
import { cheapestPosPlan, loadWelcomePlans, softwareNode } from "../_lib/plans";
import { breadcrumbNode, faqNode, graph, organizationNode, sitePageMetadata } from "@/lib/seo/site";
import { jsonLd } from "@/lib/seo/store-seo";

export const revalidate = 300;

const DESCRIPTION =
  "سيستم كاشير للمحلات من كاشو: بيع بالباركود، فواتير، ورديات ودرج، مرتجعات، وفروع، على نفس مخزون متجرك الأونلاين. يشتغل على أي لابتوب أو تابلت.";

export const metadata: Metadata = sitePageMetadata({
  title: "سيستم كاشير للمحلات مربوط بمتجرك الأونلاين | كاشو Casho",
  description: DESCRIPTION,
  path: "/pos-system",
});

// Everything here is in the shipped POS (app/(merchant)/pos, lib/pos).
const TILES: Tile[] = [
  { icon: Barcode, title: "بيع بالباركود", body: "أي قارئ USB أو بلوتوث بيشتغل من غير برنامج ولا تعريف. امسح المنتج يدخل الفاتورة على طول، حتى لو الكيبورد عربي." },
  { icon: Receipt, title: "فاتورة مطبوعة أو على واتساب", body: "اطبع الفاتورة بباركود لرقمها، أو ابعتها لعميلك على واتساب." },
  { icon: Clock, title: "ورديات ودرج", body: "كل كاشير يفتح ورديته برصيد ويقفلها بعدّ الدرج، والسيستم يقولك الفرق بين المتوقع والفعلي." },
  { icon: RefreshCw, title: "مخزون واحد مع الأونلاين", body: "البيعة في المحل بتتخصم من المتجر الإلكتروني في نفس اللحظة، والطلب الأونلاين بيتخصم من المحل." },
  { icon: CreditCard, title: "كاش وفيزا ومحفظة", body: "اقبض بالطريقة اللي تناسب عميلك، أو قسّم الفاتورة على أكتر من طريقة دفع." },
  { icon: Undo2, title: "مرتجعات واستبدال", body: "امسح الفاتورة ورجّع قطعة أو كل القطع. القطعة ترجع للمخزون، والمبلغ بيتحسب بعد الخصم." },
  { icon: PauseCircle, title: "تعليق الفاتورة", body: "عميل نسي حاجة؟ علّق فاتورته، وخدم اللي بعده، وارجع لها بضغطة." },
  { icon: GitBranch, title: "أكتر من فرع", body: "مخزون لكل فرع، وتحويلات بين الفروع بموافقتك، وكل بيعة متسجلة على فرعها." },
  { icon: Users, title: "صلاحيات للموظفين", body: "حساب لكل كاشير بصلاحياته وفرعه، وسجل بالتغييرات الحساسة عشان تعرف مين عمل إيه." },
];

const STEPS = [
  { title: "افتح حسابك", body: "سجّل في كاشو، والتجربة المجانية ٣ أيام فيها الكاشير." },
  { title: "ضيف المنتجات والباركود", body: "امسح باركود كل منتج جوه خانته، أو انقل منتجاتك من شوبيفاي أو ووكومرس." },
  { title: "وصّل القارئ", body: "وصّل قارئ الباركود زي أي كيبورد، وجرّبه من جوه شاشة الكاشير." },
  { title: "افتح وردية وبيع", body: "اكتب رصيد الدرج وابدأ. آخر اليوم اقفل الوردية وشوف التقرير." },
];

export default async function PosSystemPage() {
  const plans = await loadWelcomePlans();
  const posPlan = cheapestPosPlan(plans);
  const plan = plans.find((p) => p.name === posPlan);
  const price = plan ? (plan.monthlyPrice / 100).toLocaleString("en-US") : null;

  const faq = [
    {
      question: "سعر سيستم الكاشير كام؟",
      answer:
        posPlan && price
          ? `الكاشير موجود في باقة ${posPlan} بـ ${price} جنيه في الشهر، ومعاه المتجر الأونلاين. وتقدر تجرّبه ٣ أيام مجانًا الأول.`
          : "الكاشير جزء من باقات كاشو، ومعاه المتجر الأونلاين. شوف صفحة الأسعار، وجرّبه ٣ أيام مجانًا الأول.",
    },
    { question: "محتاج جهاز كاشير مخصوص؟", answer: "لأ، بيفتح من المتصفح على أي لابتوب أو كمبيوتر أو تابلت. وتقدر توصّل قارئ باركود USB أو بلوتوث، وتطبع الفاتورة من طابعتك." },
    { question: "بيشتغل من غير نت؟", answer: "لأ، محتاج اتصال بالإنترنت، لأن المخزون بيتحدّث لحظيًا بين المحل والمتجر الأونلاين." },
    { question: "ينفع أستخدمه من غير متجر أونلاين؟", answer: "أيوه، تقدر تبيع في المحل بس. ومنتجاتك هتبقى جاهزة لو حبيت تفتح المتجر الأونلاين بعدين." },
    { question: "مناسب لأنهي محلات؟", answer: "محلات الملابس والإكسسوارات والهدايا والإلكترونيات والمكتبات والسوبر ماركت، وأي محل بيبيع منتجات بالقطعة." },
    { question: "أقدر أعرف كل كاشير باع بكام؟", answer: "أيوه، كل وردية ليها تقرير بالمبيعات والمدفوعات والخصومات والمرتجعات وفرق الدرج، باسم الكاشير." },
  ];

  const structured = graph(
    organizationNode,
    softwareNode(plans, DESCRIPTION),
    breadcrumbNode([{ name: "سيستم كاشير", path: "/pos-system" }]),
    faqNode(faq),
  );

  return (
    <div className="al" dir="rtl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <PageHero
        eyebrow="الكاشير"
        title="سيستم كاشير لمحلك"
        accent="ومتجرك الأونلاين على نفس المخزون."
        subtitle="بيع بالباركود، اطبع الفاتورة، واقفل ورديتك وإنت عارف الدرج فيه كام. وكل قطعة بتتباع في المحل بتتحدّث على الموقع لوحدها."
        facts={["على أي لابتوب أو تابلت", "٣ أيام تجربة مجانية", ...(posPlan ? [`في باقة ${posPlan}`] : [])]}
        secondary={{ label: "شوف الأسعار", href: "/pricing" }}
      />

      <TileSection id="features" eyebrow="المميزات" title="شغل المحل كله." accent="على شاشة واحدة." tiles={TILES} surface>
        <p className="mt-8 text-center text-[15px] text-(--al-muted)">
          عايز تبيع أونلاين كمان؟{" "}
          <Link href="/online-store" className="al-link">
            اعمل متجرك الإلكتروني
          </Link>
        </p>
      </TileSection>

      <StepsSection id="steps" title="إزاي تشغّل الكاشير؟" accent="من غير تركيب." steps={STEPS} />
      <FaqSection items={faq} title="أسئلة عن سيستم الكاشير." surface />
      <RelatedLinks
        links={[
          { label: "إدارة المخزون للمتاجر", href: "/blog/inventory-management-online-store" },
          { label: "دليل لوحة تحكم كاشو", href: "/blog/casho-dashboard-complete-guide" },
          { label: "إزاي تسعّر منتجاتك صح", href: "/blog/product-pricing-from-scratch-how-to-guide" },
          { label: "أسعار الباقات", href: "/pricing" },
        ]}
      />
      <FinalCTA />
    </div>
  );
}
