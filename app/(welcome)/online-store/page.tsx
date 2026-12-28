import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Boxes, CreditCard, Globe, Megaphone, Palette, Search, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import FinalCTA from "../_components/apple/FinalCTA";
import SectionHead from "../_components/apple/SectionHead";
import { FaqSection, PageHero, RelatedLinks, StepsSection, TileSection, type Tile } from "../_components/seo/parts";
import { loadWelcomePlans, monthlyPrices, softwareNode } from "../_lib/plans";
import { THEME_CATALOG, catalogTheme } from "@/lib/themes-catalog/catalog";
import { breadcrumbNode, faqNode, graph, organizationNode, sitePageMetadata } from "@/lib/seo/site";
import { jsonLd } from "@/lib/seo/store-seo";

export const revalidate = 300;

const DESCRIPTION =
  "اعمل متجر إلكتروني احترافي في مصر من غير مبرمج: ثيمات عربية، دفع عند الاستلام وفودافون كاش وإنستاباي وكروت، وشحن ببوسطة وأرامكس. جرّب كاشو ٣ أيام مجانًا.";

export const metadata: Metadata = sitePageMetadata({
  title: "إنشاء متجر إلكتروني في مصر بالعربي وبدون برمجة | كاشو Casho",
  description: DESCRIPTION,
  path: "/online-store",
});

const TILES: Tile[] = [
  { icon: Palette, title: "ثيمات عربية جاهزة", body: `${THEME_CATALOG.length} ثيم لمجالات مختلفة، بتغيّر ألوانها وخطوطها وأقسامها من غير كود، وتبدّل بينهم من غير ما تخسر منتج.` },
  { icon: CreditCard, title: "طرق دفع مصر", body: "الدفع عند الاستلام، فودافون كاش، إنستاباي، فوري، وتحويل بنكي، والكروت أونلاين عن طريق حساب Paymob بتاعك." },
  { icon: Truck, title: "شحن من صفحة الطلب", body: "طلّع بوليصة بوسطة أو أرامكس أو مايلرز من الطلب نفسه، وعميلك يتابع شحنته من متجرك." },
  { icon: ShieldCheck, title: "حماية من الأوردرات الوهمية", body: "سجل استلام لكل رقم موبايل، وحظر للأرقام اللي بترفض، وعربون اختياري على الدفع عند الاستلام." },
  { icon: Boxes, title: "مخزون وطلبات في مكان واحد", body: "كل طلب بحالته، وكل قطعة بتتباع بتتخصم من المخزون لوحدها، بالمقاسات والألوان." },
  { icon: Megaphone, title: "تسويق وبيكسل", body: "كوبونات وعروض، وربط بيكسل فيسبوك وتيك توك وسناب عشان تقيس إعلاناتك." },
  { icon: Search, title: "جاهز لجوجل", body: "عنوان ووصف لكل صفحة، وخريطة موقع وبيانات منتجات بتتعمل لوحدها عشان جوجل يفهم متجرك." },
  { icon: Globe, title: "على اسمك أو دومينك", body: "ابدأ برابط casho.store باسم متجرك، واربط الدومين بتاعك لما تحب." },
  { icon: ShoppingCart, title: "شراء من غير حساب", body: "العميل بيطلب من الموبايل على طول، من غير ما يسجّل أو ينزّل حاجة." },
];

const STEPS = [
  { title: "سجّل واختار اسم متجرك", body: "بتاخد رابط باسم متجرك على طول، وتجربة مجانية ٣ أيام من غير بطاقة ائتمان." },
  { title: "اختار الثيم", body: "شوف الثيمات على متاجر حقيقية، واختار اللي يناسب مجالك، وحط لوجوك وألوانك." },
  { title: "ضيف منتجاتك", body: "صور وأسعار ومقاسات وألوان. أو انقل منتجاتك من شوبيفاي أو ووكومرس لو عندك متجر." },
  { title: "فعّل الدفع والشحن", body: "اختار طرق الدفع، وحدد أسعار الشحن للمحافظات، وابعت الرابط لعملائك." },
];

/** A few themes from different fields, to show what a store can look like. */
const SHOWN = ["clothes", "market", "beit"];

export default async function OnlineStorePage() {
  const plans = await loadWelcomePlans();
  const prices = monthlyPrices(plans);
  const from = prices.length ? Math.min(...prices).toLocaleString("en-US") : null;

  const faq = [
    {
      question: "عمل متجر إلكتروني في مصر بيتكلف كام؟",
      answer: from
        ? `على كاشو الاشتراك بيبدأ من ${from} جنيه في الشهر، وفيه تجربة مجانية ٣ أيام. كاشو مش بياخد نسبة من طلباتك، وبتدفع بس رسوم شركة الشحن وبوابة الدفع لو استخدمتها.`
        : "على كاشو بتدفع اشتراك شهري أو سنوي بالجنيه، وفيه تجربة مجانية ٣ أيام. كاشو مش بياخد نسبة من طلباتك، وبتدفع بس رسوم شركة الشحن وبوابة الدفع لو استخدمتها.",
    },
    { question: "محتاج مبرمج أو خبرة تقنية؟", answer: "لأ. كل حاجة من لوحة تحكم بالعربي: المنتجات، الألوان، البانرات، الدفع والشحن. ولو وقفت في حاجة كلّمنا على واتساب." },
    { question: "ينفع أبيع من غير سجل تجاري أو بطاقة ضريبية؟", answer: "كاشو مش بيطلب منك ورق عشان تفتح المتجر، بس الالتزامات القانونية والضريبية بتعتمد على نشاطك. اسأل محاسب عن وضعك، وبوابات الدفع الأونلاين ليها طلباتها هي كمان." },
    { question: "أقدر أستخدم الدومين بتاعي؟", answer: "أيوه، في الباقات اللي فيها ميزة الدومين الخاص. وبتربط الدومين اللي عندك من لوحة التحكم." },
    { question: "عندي صفحة إنستجرام أو فيسبوك، محتاج متجر ليه؟", answer: "المتجر بيخلي العميل يشوف السعر والمتاح ويطلب لوحده في أي وقت، والطلبات بتتسجل منظمة بدل ما تضيع في الرسايل. وصفحتك تفضل زي ما هي وتبعت منها الرابط." },
    { question: "لو عندي محل كمان؟", answer: "كاشو فيه كاشير للمحل بيشتغل على نفس منتجات ومخزون المتجر الأونلاين، فالبيعة في المحل بتتخصم من الموقع والعكس." },
  ];

  const structured = graph(
    organizationNode,
    softwareNode(plans, DESCRIPTION),
    breadcrumbNode([{ name: "إنشاء متجر إلكتروني", path: "/online-store" }]),
    faqNode(faq),
  );

  return (
    <div className="al" dir="rtl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <PageHero
        eyebrow="المتجر الإلكتروني"
        title="إنشاء متجر إلكتروني في مصر"
        accent="بالعربي، ومن غير برمجة."
        subtitle="كاشو بيديك متجر أونلاين باسمك جاهز يستقبل طلبات: ثيم عربي، دفع بالطرق اللي عملاءك بيستخدموها، وشحن لكل المحافظات."
        facts={["٣ أيام تجربة مجانية", "0% عمولة لكاشو على طلباتك", ...(from ? [`من ${from} ج.م في الشهر`] : [])]}
        secondary={{ label: "شوف الأسعار", href: "/pricing" }}
      />

      <StepsSection id="steps" title="إزاي تعمل متجر إلكتروني؟" accent="٤ خطوات." steps={STEPS} surface />

      <TileSection id="features" eyebrow="المميزات" title="كل اللي المتجر محتاجه." accent="من أول يوم." tiles={TILES} />

      <section aria-labelledby="themes-title" className="al-section al-section-surface">
        <SectionHead id="themes-title" eyebrow="الثيمات" title="شكل يليق بمجالك." accent="وتغيّره وقت ما تحب." />
        <div className="al-container-wide al-body">
          <ul className="grid gap-6 sm:grid-cols-3">
            {SHOWN.map((id) => catalogTheme(id))
              .filter((t) => t !== undefined && t !== null)
              .map((t) => (
                <li key={t.id}>
                  <Link href={`/themes/${t.id}`} className="group block">
                    <Image
                      src={`/themes/${t.id}-desktop.webp`}
                      alt={`متجر إلكتروني بثيم ${t.name.ar}: ${t.bestFor.ar}`}
                      width={1280}
                      height={800}
                      className="h-auto w-full rounded-(--al-r-md) border border-(--al-hair)"
                    />
                    <h3 className="al-item-title mt-4 group-hover:underline">{t.name.ar}</h3>
                    <p className="al-item-note">{t.bestFor.ar}</p>
                  </Link>
                </li>
              ))}
          </ul>
          <p className="mt-8 text-center">
            <Link href="/themes" className="al-link">
              شوف كل ثيمات المتاجر ({THEME_CATALOG.length})
            </Link>
          </p>
        </div>
      </section>

      <FaqSection items={faq} title="أسئلة عن عمل متجر إلكتروني." />
      <RelatedLinks
        surface
        links={[
          { label: "إزاي تبدأ متجر إلكتروني في مصر", href: "/blog/how-to-start-online-store-egypt" },
          { label: "خطوات إنشاء متجرك على كاشو بالتفصيل", href: "/blog/how-to-create-store-on-casho-step-by-step" },
          { label: "طرق الدفع الإلكتروني في مصر للتجار", href: "/blog/electronic-payment-egypt-merchant-guide" },
          { label: "كاشو ولا شوبيفاي؟", href: "/compare/shopify" },
          { label: "سيستم كاشير للمحلات", href: "/pos-system" },
          { label: "أسعار الباقات", href: "/pricing" },
        ]}
      />
      <FinalCTA />
    </div>
  );
}
