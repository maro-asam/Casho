// ─────────────────────────────────────────────────────────────────────────────
//  Casho Marsam theme — UI primitives (server-safe, no hooks)
//  The storefront as a design file: frames with their names above them, the
//  selection box with its handles, the dimension badge, rulers, the pointer.
// ─────────────────────────────────────────────────────────────────────────────

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ComponentProps, ReactNode } from "react";
import { ArrowLeft, ChevronLeft, Clock3, Layers, RefreshCw, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { discountPercent, FEATURE_LABEL } from "../shared/commerce";
import { marsamArabic, marsamLatin, marsamMono } from "./fonts";
import { FileGlyph, NibIcon, Pointer } from "./icons";
import type { ServiceProfile } from "./lib/service";
import { formatPrice, lazyStoreIntl, st } from "@/lib/i18n/storefront";

/** Classes for portal content (drawers, dialogs, sheets) — they render outside
 *  the store root, so they carry the theme scope and its fonts. */
export const MS_PORTAL = `store-theme-root theme-marsam ms-portal ${marsamArabic.variable} ${marsamLatin.variable} ${marsamMono.variable}`;

const nf = lazyStoreIntl.number();
export const num = (n: number) => nf.format(n);
const nf2 = lazyStoreIntl.number({ minimumIntegerDigits: 2 });
/** Two-digit numerals ("٠١"). */
export const num2 = (n: number) => nf2.format(n);
/** Delivery time in natural Arabic ("يوم واحد", "يومين", "٣ أيام", "١٤ يوم"). */
export const days = (n: number) => (n === 1 ? st("يوم واحد") : n === 2 ? st("يومين") : n <= 10 ? st("{0} أيام", num(n)) : st("{0} يوم", num(n)));

export { discountPercent };

/** A product's sizes / colors: on a studio's store the sizes are usually
 *  packages («أساسية / احترافية»), so a list of words reads as "الباقة". */
export function optionLabel(kind: "size" | "color", values: string[]) {
  if (kind === "size" && values.some((v) => /باق|package|tier|plan|أساسي|احتراف|basic|pro|premium/i.test(v))) return st("الباقة");
  return kind === "size" ? st("المقاس") : st("اللون");
}

/** "الباقة: احترافية" / "اسم البراند: نخلة" for a chosen option on cart rows. */
export function featureLabel(key: string, value: string) {
  const label = key === "size" || key === "color" ? optionLabel(key, [value]) : (FEATURE_LABEL[key] ?? key);
  return `${label}: ${value}`;
}

/** Stagger index for reveal / menu animations. */
export const delay = (d: number) => ({ "--d": d }) as CSSProperties;
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

// ─── Buttons ────────────────────────────────────────────────────────────────

type BtnVariant = "solid" | "outline" | "accent" | "light" | "ghost" | "wa";
type BtnSize = "sm" | "md" | "lg";

/** Ink-filled, a hairline outline, the selection color for the one action
 *  that deserves it (the cart, "share"), light on dark bands. */
export function btn({
  variant = "solid",
  size = "md",
  full,
  icon,
  className,
}: { variant?: BtnVariant; size?: BtnSize; full?: boolean; icon?: boolean; className?: string } = {}) {
  return cn("ms-btn", `ms-btn--${variant}`, size !== "md" && `ms-btn--${size}`, full && "ms-btn--full", icon && "ms-btn--icon", className);
}

export function Chevron({ className }: { className?: string }) {
  return <ChevronLeft aria-hidden className={cn("size-[1em] shrink-0 ltr:rotate-180", className)} />;
}

/** Arrow toward the reading end; travels a little when its link is hovered. */
export function Arrow({ className }: { className?: string }) {
  return <ArrowLeft aria-hidden className={cn("ms-arrow ltr:rotate-180", className)} />;
}

export function TextLink({ href, children, className, arrow = true }: { href: string; children: ReactNode; className?: string; arrow?: boolean }) {
  return (
    <Link href={href} className={cn("ms-link", className)}>
      <span className="ms-underline">{children}</span>
      {arrow && <Arrow />}
    </Link>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────

export function Wrap({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("ms-wrap", className)} {...props} />;
}

/** A full-bleed band: the canvas, the dotted canvas, the panel gray, or ink. */
export function Band({ tone = "page", className, ...props }: ComponentProps<"section"> & { tone?: "page" | "dots" | "alt" | "ink" }) {
  return <section data-tone={tone} className={cn("ms-band", className)} {...props} />;
}

/** The name a design tool prints above a frame: "# اسم". */
export function FrameLabel({ children, index, className }: { children: ReactNode; index?: number; className?: string }) {
  return (
    <p className={cn("ms-framelabel", className)}>
      <span aria-hidden className="ms-framelabel-hash">
        {index !== undefined ? num2(index) : "#"}
      </span>
      <span className="truncate">{children}</span>
    </p>
  );
}

/** The selection box: an outline with a square handle on each corner. */
export function Handles({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("ms-handles", className)}>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/** The badge a design tool shows under a selected frame (its size) — here,
 *  whatever measures the thing: a price, a count. */
export function DimBadge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("ms-dim", className)}>{children}</span>;
}

/** A collaborator's pointer with their name tag. */
export function Cursor({ name, tone = "accent", className, style }: { name: string; tone?: "accent" | "pink" | "lime" | "ink"; className?: string; style?: CSSProperties }) {
  return (
    <span aria-hidden className={cn("ms-cursor", className)} data-tone={tone} style={style}>
      <Pointer className="ms-cursor-arrow" />
      <span className="ms-cursor-tag">{name}</span>
    </span>
  );
}

/** A ruler strip: ticks every 10px, numbers every 100px. */
export function Ruler({ className, vertical }: { className?: string; vertical?: boolean }) {
  return (
    <span aria-hidden className={cn("ms-ruler", className)} data-axis={vertical ? "y" : "x"}>
      {!vertical &&
        Array.from({ length: 24 }, (_, i) => (
          <b key={i} style={{ insetInlineStart: `${i * 100 + 3}px` }}>
            {i * 100}
          </b>
        ))}
    </span>
  );
}

/** Section head: a numbered frame label, the bold title, a note and "عرض الكل". */
export function SectionHead({
  kicker,
  index,
  title,
  note,
  href,
  linkLabel = st("عرض الكل"),
  align = "start",
  actions,
  className,
}: {
  kicker?: string;
  index?: number;
  title: string;
  note?: string;
  href?: string;
  linkLabel?: string;
  align?: "center" | "start";
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("ms-head", className)} data-align={align}>
      <div className="ms-head-copy">
        {kicker && (
          <FrameLabel index={index} className="ms-reveal">
            {kicker}
          </FrameLabel>
        )}
        <h2 className="ms-h2 ms-reveal text-balance" style={delay(1)}>
          {title}
        </h2>
        {note && (
          <p className="ms-note ms-reveal text-balance" style={delay(2)}>
            {note}
          </p>
        )}
      </div>
      {(href || actions) && (
        <div className="ms-head-actions">
          {actions}
          {href && <TextLink href={href}>{linkLabel}</TextLink>}
        </div>
      )}
    </header>
  );
}

export function Crumbs({ items, className }: { items: { label: string; href?: string }[]; className?: string }) {
  return (
    <nav aria-label={st("مسار التصفح")} className={cn("min-w-0", className)}>
      <ol className="ms-crumbs">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className={cn("flex min-w-0 items-center gap-2", last && "min-w-0 flex-1")}>
              {item.href && !last ? (
                <Link href={item.href} className="inline-flex min-h-8 items-center hover:text-(--ms-ink)">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="truncate text-(--ms-ink)">
                  {item.label}
                </span>
              )}
              {!last && <span aria-hidden className="ms-crumb-sep">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Page header: breadcrumbs as a file path, a frame label, a bold title and a note. */
export function PageHead({
  kicker,
  title,
  note,
  crumbs,
  children,
  align = "start",
  className,
}: {
  kicker?: string;
  title: string;
  note?: ReactNode;
  crumbs?: { label: string; href?: string }[];
  children?: ReactNode;
  align?: "center" | "start";
  className?: string;
}) {
  return (
    <header className={cn("ms-pagehead", className)} data-align={align}>
      {crumbs && <Crumbs items={crumbs} className="ms-pagehead-crumbs" />}
      {kicker && <FrameLabel>{kicker}</FrameLabel>}
      <h1 className="ms-h1 text-balance">{title}</h1>
      {note && <div className="ms-note">{note}</div>}
      {children}
    </header>
  );
}

// ─── Commerce ───────────────────────────────────────────────────────────────

export function Price({
  price,
  compareAt,
  size = "md",
  save = false,
  from,
  className,
}: {
  price: number;
  compareAt?: number | null;
  size?: "sm" | "md" | "lg" | "xl";
  save?: boolean;
  from?: boolean;
  className?: string;
}) {
  const off = discountPercent(price, compareAt);
  return (
    <p className={cn("ms-pricebox", className)} data-size={size}>
      <span className={cn("ms-price", off > 0 && "ms-price--sale")}>
        {off > 0 && <span className="sr-only">{st("السعر بعد الخصم:")}{" "}</span>}
        {from && st("من ")}
        {formatPrice(price)}
      </span>
      {off > 0 && (
        <>
          <s className="ms-was">
            <span className="sr-only">{st("السعر قبل الخصم:")}{" "}</span>
            {formatPrice(compareAt!)}
          </s>
          {save && <span className="ms-save">{st("وفّر {0}٪", num(off))}</span>}
        </>
      )}
    </p>
  );
}

export function Rating({ value, count, size = "sm", className }: { value: number; count?: number; size?: "sm" | "md"; className?: string }) {
  const full = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="sr-only">{st("التقييم {0} من ٥", value.toFixed(1))}</span>
      <span aria-hidden className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(size === "sm" ? "size-3" : "size-4", i <= full ? "fill-(--ms-star) text-(--ms-star)" : "fill-transparent text-(--ms-ink-3)")} strokeWidth={1.5} />
        ))}
      </span>
      {count !== undefined && (
        <span aria-hidden className={cn("ms-num text-(--ms-ink-2)", size === "sm" ? "text-xs" : "text-sm")}>
          ({num(count)})
        </span>
      )}
    </span>
  );
}

/** Delivery and revisions in a line ("٣ أيام · تعديلين") — only what the product says. */
export function ServiceFacts({ profile, className, max = 2 }: { profile: ServiceProfile; className?: string; max?: number }) {
  const facts: { icon: ReactNode; label: string; key: string }[] = [];
  if (profile.delivery) facts.push({ key: "d", icon: <Clock3 />, label: profile.delivery.count ? days(profile.delivery.count) : profile.delivery.label });
  if (profile.revisions) facts.push({ key: "r", icon: <RefreshCw />, label: revisionsLabel(profile.revisions) });
  if (profile.concepts?.count) facts.push({ key: "c", icon: <Layers />, label: st("{0} مقترح", num(profile.concepts.count)) });
  if (facts.length === 0) return null;
  return (
    <ul className={cn("ms-facts", className)}>
      {facts.slice(0, max).map((f) => (
        <li key={f.key}>
          {f.icon}
          {f.label}
        </li>
      ))}
    </ul>
  );
}

export function revisionsLabel(r: NonNullable<ServiceProfile["revisions"]>) {
  if (r.unlimited) return st("تعديلات مفتوحة");
  if (r.count === null) return r.label;
  if (r.count === 0) return st("من غير تعديلات");
  if (r.count === 1) return st("تعديل واحد");
  if (r.count === 2) return st("تعديلين");
  return st("{0} تعديلات", num(r.count));
}

/** File types as little pages with their extension. */
export function FileChips({ formats, max = 6, className }: { formats: string[]; max?: number; className?: string }) {
  if (formats.length === 0) return null;
  const shown = formats.slice(0, max);
  return (
    <ul className={cn("ms-files", className)} aria-label={st("الملفات")}>
      {shown.map((f) =>
        /^[A-Z0-9]{2,7}$/.test(f) ? (
          <li key={f}>
            <FileGlyph ext={f} className="ms-file" />
          </li>
        ) : (
          <li key={f} className="ms-file-word">
            {f}
          </li>
        ),
      )}
      {formats.length > max && <li className="ms-file-word">+{num(formats.length - max)}</li>}
    </ul>
  );
}

/** "متوفر" / "كمية محدودة" / "خلص" from real stock; digital is always ready. */
export function StockLine({ stock, count, digital, className }: { stock: number; count?: boolean; digital?: boolean; className?: string }) {
  if (digital)
    return (
      <p className={cn("ms-stock", className)} data-level="ok">
        {st("تسليم رقمي — من غير شحن")}
      </p>
    );
  if (stock <= 0)
    return (
      <p className={cn("ms-stock", className)} data-level="out">
        {st("خلص من المخزن حاليًا")}
      </p>
    );
  if (stock <= 5)
    return (
      <p className={cn("ms-stock", className)} data-level="low">
        {st("كمية محدودة")}{count ? st(" — باقي {0} بس", num(stock)) : ""}
      </p>
    );
  return (
    <p className={cn("ms-stock", className)} data-level="ok">
      {st("متوفر وجاهز للطلب")}
    </p>
  );
}

/** Product image filling its frame; without one, a nib in frame marks stands in. */
export function PlateImage({
  src,
  sizes,
  priority,
  className,
  alt = "",
  fit = "cover",
}: {
  src: string | null | undefined;
  sizes: string;
  priority?: boolean;
  className?: string;
  alt?: string;
  fit?: "contain" | "cover";
}) {
  if (!src || src.includes("product-placeholder")) {
    return (
      <span aria-hidden className="ms-noimg absolute inset-0 grid place-items-center text-(--ms-ink-3)">
        <NibIcon className="size-[26%] min-w-6 max-w-14" strokeWidth={1.1} />
      </span>
    );
  }
  return <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={cn(fit === "contain" ? "object-contain p-[6%]" : "object-cover", className)} />;
}

/** Category photo, or its initial set big on the frame. */
export function CategoryArt({ name, image, sizes, className, priority }: { name: string; image: string | null; sizes: string; className?: string; priority?: boolean }) {
  if (image) return <Image src={image} alt="" fill sizes={sizes} priority={priority} className={cn("object-cover", className)} />;
  return (
    <span aria-hidden className="ms-monogram absolute inset-0">
      {[...name.trim()][0]}
    </span>
  );
}

// ─── States ─────────────────────────────────────────────────────────────────

export function Empty({ icon, title, description, action, className }: { icon: ReactNode; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-16 text-center sm:py-24", className)}>
      <span className="ms-empty-icon">
        {icon}
        <Handles />
      </span>
      <h2 className="ms-h3 mt-7">{title}</h2>
      {description && <p className="mt-3 max-w-md text-[0.9375rem] leading-7 text-(--ms-ink-2)">{description}</p>}
      {action && <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

export function Notice({ icon, children, className }: { icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("ms-notebox", className)}>
      <span className="mt-0.5 shrink-0 text-(--ms-sel-ink) [&_svg]:size-[1.125rem]">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
