import Image from "next/image";
import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import type { AboutViewProps, ContactViewProps, StoreContact, PolicyViewProps, TrackViewProps } from "../../types";
import { OrderTracker, type TrackSkin } from "../../shared/track/OrderTracker";
import { PolicyDocument, type PolicySkin } from "../../shared/policies/PolicyDocument";
import { getSocialLinks, whatsappHref } from "../../shared/social";
import { Arrow, Empty, Kicker, PageHead, TextLink, Wrap, btn, num } from "../ui";
import ContactForm from "./ContactForm";
import { st } from "@/lib/i18n/storefront";

function Channels({ contact }: { contact: StoreContact }) {
  const wa = whatsappHref(contact.whatsapp);
  const rows = [
    ...(wa ? [{ label: st("واتساب"), value: contact.whatsapp!, href: wa, Icon: MessageCircle, ltr: true }] : []),
    ...(contact.email ? [{ label: st("البريد الإلكتروني"), value: contact.email, href: `mailto:${contact.email}`, Icon: Mail, ltr: true }] : []),
    ...getSocialLinks(contact).map((s) => ({ label: s.label, value: st("تابعنا"), href: s.href, Icon: s.Icon, ltr: false })),
  ];
  if (rows.length === 0) return null;
  return (
    <ul className="ws-group">
      {rows.map(({ label, value, href, Icon, ltr }) => (
        <li key={label}>
          <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="ws-row group">
            <span className="ws-row-icon">
              <Icon aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-(--ws-ink-2)">{label}</span>
              <span className="mt-0.5 block truncate text-(--ws-ink)" dir={ltr ? "ltr" : undefined}>
                <span className="inline-block">{value}</span>
              </span>
            </span>
            <Arrow className="text-(--ws-ink-3)" />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function WarshaAbout({ store, logo, coverImage, description, contact, productCount, categoryCount }: AboutViewProps) {
  return (
    <div className="pb-20">
      <Wrap>
        <PageHead kicker={st("حكايتنا")} title={st("عن {0}", store.name)} crumbs={[{ label: st("الرئيسية"), href: buildStoreUrl(store.slug) }, { label: st("عن المتجر") }]} />
      </Wrap>
      {coverImage && (
        <Wrap>
          <div className="ws-reveal relative aspect-[16/10] overflow-hidden rounded-(--ws-r-sm) sm:aspect-[21/9]">
            <Image src={coverImage} alt="" fill priority sizes="(max-width: 1200px) 100vw, 1200px" className="object-cover" />
          </div>
        </Wrap>
      )}
      <Wrap className="ws-about">
        <div className="min-w-0">
          {logo && (
            <span className="relative mb-8 block size-20 overflow-hidden rounded-full ring-1 ring-(--ws-line-accent) ring-offset-4 ring-offset-(--ws-bg)">
              <Image src={logo} alt="" fill sizes="80px" className="object-cover" />
            </span>
          )}
          <p className="ws-statement whitespace-pre-line">{description?.trim() || st("أهلًا بيك في {0}. اختار القطعة اللي تشبهك واطلبها بسهولة، وإحنا هنتواصل معاك نأكد كل التفاصيل.", store.name)}</p>
          <dl className="ws-about-stats">
            {[
              { n: productCount, l: st("قطعة") },
              { n: categoryCount, l: st("مجموعة") },
            ].map((s) => (
              <div key={s.l}>
                <dd className="ws-stat-value">{num(s.n)}</dd>
                <dt className="mt-2 text-sm text-(--ws-ink-2)">{s.l}</dt>
              </div>
            ))}
          </dl>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href={buildStoreUrl(store.slug, "/products")} className={btn({ size: "lg" })}>
              {st("تسوّق المنتجات")}
            </Link>
            <TextLink href={buildStoreUrl(store.slug, "/contact")}>{st("تواصل معانا")}</TextLink>
          </div>
        </div>
        <aside className="min-w-0">
          <Kicker>{st("طرق التواصل")}</Kicker>
          <div className="mt-4">
            <Channels contact={contact} />
          </div>
          {!contact.whatsapp && !contact.email && getSocialLinks(contact).length === 0 && <p className="mt-4 text-sm text-(--ws-ink-2)">{st("المتجر هيتواصل معاك على رقمك بعد ما تطلب.")}</p>}
        </aside>
      </Wrap>
    </div>
  );
}

export function WarshaContact({ store, contact }: ContactViewProps) {
  const wa = whatsappHref(contact.whatsapp);
  const hasAny = !!wa || !!contact.email || getSocialLinks(contact).length > 0;
  return (
    <Wrap className="pb-20">
      <PageHead kicker={st("إحنا هنا")} title={st("تواصل معانا")} note={st("سؤال عن مقاس، خامة، أو طلب؟ ابعتلنا وهنرد عليك.")} crumbs={[{ label: st("الرئيسية"), href: buildStoreUrl(store.slug) }, { label: st("تواصل معانا") }]} />
      {!hasAny ? (
        <Empty
          icon={<MessageCircle />}
          title={st("المتجر لسه مضافش وسيلة تواصل")}
          description={st("لما تطلب، المتجر هيتواصل معاك على رقم الموبايل اللي هتكتبه.")}
          action={
            <Link href={buildStoreUrl(store.slug, "/products")} className={btn()}>
              {st("كل المنتجات")}
            </Link>
          }
        />
      ) : (
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          <section>
            <Kicker>{st("كلّمنا مباشرة")}</Kicker>
            <div className="mt-4">
              <Channels contact={contact} />
            </div>
          </section>
          {(wa || contact.email) && (
            <section className="ws-panel p-6 sm:p-8">
              <h2 className="ws-h3">{st("ابعتلنا رسالة")}</h2>
              <p className="mb-6 mt-4 text-sm text-(--ws-ink-2)">{wa ? st("هتتفتح محادثة واتساب ورسالتك جاهزة.") : st("هيتفتح الإيميل ورسالتك جاهزة.")}</p>
              <ContactForm storeName={store.name} whatsappHref={wa} email={contact.email} />
            </section>
          )}
        </div>
      )}
    </Wrap>
  );
}

const TRACK_SKIN: TrackSkin = {
  label: "text-sm text-(--ws-ink)",
  field: "ws-field",
  button: btn({ size: "lg", full: true }),
  secondary: btn({ variant: "outline" }),
  panel: "ws-panel p-5 sm:p-7",
  ok: "var(--ws-ok)",
  warn: "var(--ws-warn)",
  bad: "var(--ws-error)",
};

export function WarshaTrack({ store, whatsapp, initialCode, order }: TrackViewProps) {
  return (
    <Wrap className="pb-20">
      <PageHead
        kicker={st("طلبك")}
        title={st("تتبّع طلبك")}
        note={order ? undefined : st("اكتب رقم الطلب والموبايل اللي طلبت بيه، وتابع طلبك خطوة بخطوة.")}
        crumbs={[{ label: st("الرئيسية"), href: buildStoreUrl(store.slug) }, { label: st("تتبّع طلبك") }]}
      />
      <div className="mx-auto max-w-3xl">
        <OrderTracker storeSlug={store.slug} whatsapp={whatsapp} initialCode={initialCode} initialOrder={order} skin={TRACK_SKIN} />
      </div>
    </Wrap>
  );
}

export function WarshaPolicy({ store, policy, policies }: PolicyViewProps) {
  return (
    <Wrap className="pb-20">
      <PageHead kicker={st("سياسات المتجر")} title={policy.title} crumbs={[{ label: st("الرئيسية"), href: buildStoreUrl(store.slug) }, { label: policy.title }]} />
      <div className="mx-auto max-w-5xl">
        <PolicyDocument storeSlug={store.slug} policy={policy} policies={policies} skin={POLICY_SKIN} />
      </div>
    </Wrap>
  );
}

const POLICY_SKIN: PolicySkin = {
  heading: "ws-h3",
  text: "text-(--ws-ink)",
  meta: "text-(--ws-ink-2)",
  navItem: "rounded-full border border-(--ws-line) px-4 text-(--ws-ink-2) hover:text-(--ws-ink) lg:rounded-(--ws-r-sm) lg:border-transparent lg:px-3",
  navActive: "border-(--ws-ink) text-(--ws-ink) font-semibold lg:border-transparent lg:bg-(--ws-fill)",
  marker: "var(--ws-accent)",
};
