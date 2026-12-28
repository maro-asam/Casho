import type { Metadata } from "next";
import { breadcrumbNode, graph, sitePageMetadata } from "@/lib/seo/site";
import { jsonLd } from "@/lib/seo/store-seo";
import Link from "next/link";
import { ArrowLeft, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

export const metadata: Metadata = sitePageMetadata({
  title: "تواصل مع كاشو Casho | تليفون وواتساب وعنوان",
  description:
    "كلّم فريق كاشو على الموبايل أو واتساب 01014344053 أو بالإيميل، أو زورنا في 58 شارع الحجاز، مصر الجديدة، القاهرة. للاستفسار عن المتجر والكاشير والاشتراك.",
  path: "/contact-us",
});

const EMAIL = "cashostore0@gmail.com";
const PHONE = "01014344053";
const PHONE_INTL = "+201014344053";
const ADDRESS_AR = "58 شارع الحجاز، برج أمون، مصر الجديدة، القاهرة";
const ADDRESS_EN = "58 Hegaz St., Amoun Tower, Heliopolis, Cairo, Egypt";

const CHANNELS = [
  {
    icon: Mail,
    label: "البريد الإلكتروني",
    value: EMAIL,
    href: `mailto:${EMAIL}`,
    hint: "ابعتلنا رسالة بتفاصيل استفسارك",
    ltr: true,
  },
  {
    icon: Phone,
    label: "الموبايل",
    value: PHONE,
    href: `tel:${PHONE_INTL}`,
    hint: "كلّمنا على طول",
    ltr: true,
  },
  {
    icon: MessageCircle,
    label: "واتساب",
    value: PHONE,
    href: `https://wa.me/${PHONE_INTL.slice(1)}`,
    hint: "ابعتلنا على واتساب",
    ltr: true,
  },
];

const PAGES = [
  { label: "عن كاشو", href: "/about" },
  { label: "سياسة الخصوصية", href: "/privacy-policy" },
  { label: "سياسة الاسترداد", href: "/refund-policy" },
  { label: "الشروط والأحكام", href: "/terms" },
];

export default function ContactUsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16" dir="rtl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(graph(breadcrumbNode([{ name: "تواصل معانا", path: "/contact-us" }]))) }}
      />
      <header className="max-w-2xl">
        <h1 className="al-page-title">تواصل معانا</h1>
        <p className="mt-3 leading-7 text-(--al-muted)">
          عندك سؤال عن كاشو، مشكلة في متجرك، أو استفسار عن الاشتراك والرصيد؟ كلّمنا من أي طريقة تحت وهنرد عليك في أسرع وقت.
        </p>
      </header>

      <section aria-label="طرق التواصل" className="mt-10 grid gap-4 sm:grid-cols-3">
        {CHANNELS.map(({ icon: Icon, label, value, href, hint, ltr }) => (
          <a
            key={label}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noreferrer" : undefined}
            className="group al-tile p-5"
          >
            <span className="grid size-10 place-items-center rounded-(--al-r-sm) bg-(--al-well) text-(--al-link)">
              <Icon className="size-5" />
            </span>
            <p className="mt-4 text-[15px] text-(--al-muted)">{label}</p>
            <p className="mt-1 break-all font-semibold text-(--al-text)" dir={ltr ? "ltr" : undefined}>
              {value}
            </p>
            <p className="mt-2 text-[13px] text-(--al-muted)">{hint}</p>
          </a>
        ))}
      </section>

      <section aria-labelledby="address-title" className="mt-4 al-tile p-5">
        <div className="flex items-start gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-(--al-r-sm) bg-(--al-well) text-(--al-link)">
            <MapPin className="size-5" />
          </span>
          <div>
            <h2 id="address-title" className="text-[15px] text-(--al-muted)">
              عنوان الشركة
            </h2>
            <address className="mt-1 not-italic">
              <p className="font-semibold text-(--al-text)">{ADDRESS_AR}</p>
              <p className="mt-1 text-[15px] text-(--al-muted)" dir="ltr">
                {ADDRESS_EN}
              </p>
            </address>
          </div>
        </div>
      </section>

      <section aria-labelledby="pages-title" className="mt-12">
        <h2 id="pages-title" className="al-page-h2">
          صفحات تهمّك
        </h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {PAGES.map((page) => (
            <li key={page.href}>
              <Link
                href={page.href}
                className="flex items-center justify-between rounded-[12px] bg-(--al-tile) px-5 py-3.5 text-[15px]"
              >
                <span>{page.label}</span>
                <ArrowLeft className="size-4 text-(--al-muted)" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 al-tile p-5 text-[15px] leading-7 text-(--al-muted)">
        <p>
          <strong className="text-(--al-text)">بتشتري من متجر على كاشو؟</strong> كل متجر مسؤول عن طلباته وشحنه واسترجاعه — تواصل مع صاحب
          المتجر مباشرة من بيانات التواصل الموجودة في متجره. ولو المتجر مش بيرد، ابعتلنا على{" "}
          <a href={`mailto:${EMAIL}`} className="text-(--al-link) underline underline-offset-4" dir="ltr">
            {EMAIL}
          </a>{" "}
          ومعاك رقم الطلب.
        </p>
      </section>
    </div>
  );
}
