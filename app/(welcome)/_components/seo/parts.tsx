import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import FaqList from "../apple/FaqList";
import SectionHead from "../apple/SectionHead";

// Parts of the pages people reach from a search (/online-store, /pos-system,
// /pricing). Same kit as the home page (apple/DESIGN.md); Arabic only, like
// /about. Every feature named on them maps to shipped code.

export type Tile = { icon: LucideIcon; title: string; body: string };

export function PageHero({
  eyebrow,
  title,
  accent,
  subtitle,
  facts,
  secondary,
  compact,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  subtitle: string;
  facts?: string[];
  secondary?: { label: string; href: string };
  /** The next section carries the page (pricing cards): less air, no buttons. */
  compact?: boolean;
}) {
  return (
    <section aria-labelledby="page-title" className={cn("al-section pt-[clamp(120px,14vw,170px)]!", compact && "pb-0!")}>
      <div className="al-container text-center">
        <p className="al-eyebrow">{eyebrow}</p>
        <h1 id="page-title" className="al-section-title mx-auto mt-3 max-w-[900px] text-balance">
          <span className="block">{title}</span>
          <span className="al-gradient-text block pb-[0.06em]">{accent}</span>
        </h1>
        <p className="al-subhead mx-auto mt-6 max-w-[660px] text-pretty">{subtitle}</p>
        {compact ? null : (
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <Link href="/register" className="al-btn al-btn-filled">
              ابدأ تجربتك المجانية
            </Link>
            {secondary ? (
              <Link href={secondary.href} className="al-link">
                {secondary.label}
                <ArrowLeft className="size-4" strokeWidth={2} />
              </Link>
            ) : null}
          </div>
        )}
        {facts ? (
          <ul className="mt-10 flex flex-wrap justify-center gap-x-7 gap-y-3 text-[15px] text-(--al-muted)">
            {facts.map((fact) => (
              <li key={fact} className="inline-flex items-center gap-2">
                <Check className="size-4 shrink-0 text-(--al-tint)" strokeWidth={2.4} aria-hidden />
                {fact}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export function TileSection({
  id,
  eyebrow,
  title,
  accent,
  subtitle,
  tiles,
  surface,
  children,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  accent?: string;
  subtitle?: string;
  tiles: Tile[];
  surface?: boolean;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("al-section", surface && "al-section-surface")}>
      <SectionHead id={id} eyebrow={eyebrow} title={title} accent={accent} subtitle={subtitle} />
      <div className="al-container-wide al-body">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map(({ icon: Icon, title: name, body }) => (
            <li key={name} className="al-tile p-6">
              <span className="grid size-10 place-items-center rounded-(--al-r-sm) bg-(--al-well) text-(--al-link)">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-[19px] font-semibold">{name}</h3>
              <p className="mt-2 text-[15px] leading-7 text-(--al-muted)">{body}</p>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </section>
  );
}

export function StepsSection({
  id,
  title,
  accent,
  steps,
  surface,
}: {
  id: string;
  title: string;
  accent?: string;
  steps: { title: string; body: string }[];
  surface?: boolean;
}) {
  return (
    <section aria-labelledby={id} className={cn("al-section", surface && "al-section-surface")}>
      <SectionHead id={id} title={title} accent={accent} />
      <ol className="al-container-wide al-body grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step.title} className="al-tile p-6">
            <span className="text-[28px] font-bold text-(--al-link) tabular-nums">{i + 1}</span>
            <h3 className="mt-2 text-[19px] font-semibold">{step.title}</h3>
            <p className="mt-2 text-[15px] leading-7 text-(--al-muted)">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function FaqSection({
  items,
  title = "أسئلة بتتسأل كتير.",
  surface,
}: {
  items: { question: string; answer: string }[];
  title?: string;
  surface?: boolean;
}) {
  return (
    <section aria-labelledby="page-faq" className={cn("al-section", surface && "al-section-surface")}>
      <SectionHead id="page-faq" eyebrow="الأسئلة" title={title} />
      <div className="al-container al-body">
        <FaqList items={items} />
      </div>
    </section>
  );
}

/** Where to go next: other pages and the articles on the same subject. */
export function RelatedLinks({ links, surface }: { links: { label: string; href: string }[]; surface?: boolean }) {
  return (
    <nav aria-labelledby="page-related" className={cn("al-section py-[clamp(56px,7vw,90px)]!", surface && "al-section-surface")}>
      <div className="al-container">
        <h2 id="page-related" className="al-page-h2">
          كمّل قراية
        </h2>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="al-tile flex items-center justify-between gap-4 rounded-[12px]! px-5 py-3.5 text-[15px]">
                <span>{link.label}</span>
                <ArrowLeft className="size-4 shrink-0 text-(--al-muted)" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
