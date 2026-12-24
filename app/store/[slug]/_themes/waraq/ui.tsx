// ─────────────────────────────────────────────────────────────────────────────
//  Casho Waraq theme — UI primitives (server-safe, no hooks): the pen stroke,
//  the highlighter, the torn edge, and the shop's buttons, heads and commerce bits
// ─────────────────────────────────────────────────────────────────────────────

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ComponentProps, ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ShoppingBag, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { FEATURE_LABEL, discountPercent } from "../shared/commerce";
import { waraqDisplay, waraqHand } from "./fonts";
import { isVariety, swatchFill } from "./lib/waraq";
import { formatPrice, lazyStoreIntl, st } from "@/lib/i18n/storefront";

/** Classes for portal content (drawers, dialogs, sheets) — they render outside
 *  the store root, so they carry the theme scope and its display face. */
export const NS_PORTAL = `store-theme-root theme-waraq wq-portal ${waraqDisplay.variable} ${waraqHand.variable}`;

const nf = lazyStoreIntl.number();
export const num = (n: number) => nf.format(n);
const nf2 = lazyStoreIntl.number({ minimumIntegerDigits: 2 });
/** Two-digit numerals ("٠١"). */
export const num2 = (n: number) => nf2.format(n);
/** Delivery time in natural Arabic ("يوم واحد", "يومين", "٣ أيام", "١٤ يوم"). */
export const days = (n: number) => (n === 1 ? st("يوم واحد") : n === 2 ? st("يومين") : n <= 10 ? st("{0} أيام", num(n)) : st("{0} يوم", num(n)));

export { discountPercent, isVariety };

/** Option label on product pages and cart rows: "المقاس", "اللون", or "النوع"
 *  for values that aren't colors (prints, fits, scents). */
export function optionLabel(kind: "size" | "color", values: string[]) {
  if (kind === "size") return st("المقاس");
  if (isVariety(values)) return st("النوع");
  return st("اللون");
}

/** "اللون: كحلي" / "المقاس: M" for a chosen option on cart rows. */
export function featureLabel(key: string, value: string) {
  const label = key === "color" ? optionLabel("color", [value]) : (FEATURE_LABEL[key] ?? key);
  return `${label}: ${value}`;
}

/** A cart line's chosen options, one "اللون: كحلي" per entry. */
export function featureLines(features: Record<string, string> | null | undefined) {
  return Object.entries(features ?? {})
    .filter(([, v]) => v)
    .map(([k, v]) => featureLabel(k, v));
}

/** "خصم ٢٠٪" from a real discount, or null. */
export function saveBadge(price: number, compareAt: number | null | undefined) {
  const off = discountPercent(price, compareAt);
  return off > 0 ? st("خصم {0}٪", num(off)) : null;
}

// ─── The desk's marks ───────────────────────────────────────────────────────

/** The pen stroke: a quick hand-drawn underline in the accent (a red pen),
 *  drawn in when it scrolls into view. */
export function Rule({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 120 12" preserveAspectRatio="none" className={cn("wq-rule", className)} style={style}>
      <path pathLength={1} d="M2 8.5 C 22 4.5, 44 3.5, 66 5.5 S 104 8, 118 4" />
    </svg>
  );
}

/** A torn paper edge between two bands (the footer's top): the next band's
 *  color, cut in small uneven teeth. */
export function RuleEdge({ className, flip }: { className?: string; flip?: boolean }) {
  return <span aria-hidden className={cn("wq-rule-edge", flip && "wq-rule-edge--flip", className)} />;
}

/** A title with a highlighter swipe behind its last word or two — the mark
 *  every section head carries. Short titles get it whole. */
export function Highlighted({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  if (words.length <= 2) return <mark className="wq-hl">{text}</mark>;
  const tail = words.length > 4 ? 2 : 1;
  return (
    <>
      {words.slice(0, -tail).join(" ")}{" "}
      <mark className="wq-hl">{words.slice(-tail).join(" ")}</mark>
    </>
  );
}

/** Stagger index for reveal / menu animations. */
export const delay = (d: number) => ({ "--d": d }) as CSSProperties;
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

// ─── Buttons ────────────────────────────────────────────────────────────────

type BtnVariant = "solid" | "outline" | "light" | "ghost-light" | "ghost" | "wa";
type BtnSize = "sm" | "md" | "lg";

/** The house buttons: the primary filled, a hairline outline, a light one on
 *  photos, a clear one with a white line and WhatsApp green. Labels stay
 *  plain and big enough to tap; the corners follow the Studio's button
 *  setting (`--store-btn-radius`). */
export function btn({
  variant = "solid",
  size = "md",
  full,
  icon,
  className,
}: { variant?: BtnVariant; size?: BtnSize; full?: boolean; icon?: boolean; className?: string } = {}) {
  return cn("wq-btn", `wq-btn--${variant}`, size !== "md" && `wq-btn--${size}`, full && "wq-btn--full", icon && "wq-btn--icon", className);
}

/** Chevron toward the reading end. */
export function Chevron({ className }: { className?: string }) {
  return <ChevronLeft aria-hidden className={cn("size-[1em] shrink-0 ltr:rotate-180", className)} />;
}

/** Arrow toward the reading end; travels a little when its link is hovered. */
export function Arrow({ className }: { className?: string }) {
  return <ArrowLeft aria-hidden className={cn("wq-arrow ltr:rotate-180", className)} />;
}

/** Text link whose underline draws in from the start on hover. */
export function TextLink({ href, children, className, arrow = true }: { href: string; children: ReactNode; className?: string; arrow?: boolean }) {
  return (
    <Link href={href} className={cn("wq-link", className)}>
      <span className="wq-underline">{children}</span>
      {arrow && <Arrow />}
    </Link>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────

export function Wrap({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("wq-wrap", className)} {...props} />;
}

/** A full-bleed band: the page, the mist band (the secondary mixed into the
 *  page), or ink (the primary deepened, light text). */
export function Band({ tone = "page", className, ...props }: ComponentProps<"section"> & { tone?: "page" | "alt" | "ink" }) {
  return <section data-tone={tone} className={cn("wq-band", className)} {...props} />;
}

/** A small margin note over a title, written by hand in the accent. */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("wq-kicker", className)}>{children}</p>;
}

/** Section head. On the start (the theme's default, like a shop's shelf
 *  label): the title with the wave under it and "عرض الكل" on the end.
 *  Centered for the story bands: label, title, wave, note, then the link. */
export function SectionHead({
  kicker,
  title,
  note,
  href,
  linkLabel = st("عرض الكل"),
  align = "start",
  actions,
  className,
}: {
  kicker?: string;
  title: string;
  note?: string;
  href?: string;
  linkLabel?: string;
  align?: "center" | "start";
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("wq-head", className)} data-align={align}>
      <div className="wq-head-copy">
        {kicker && <Kicker className="wq-reveal">{kicker}</Kicker>}
        <h2 className="wq-h2 wq-reveal text-balance" style={delay(1)}>
          <Highlighted text={title} />
        </h2>
        {note && (
          <p className="wq-note wq-reveal text-balance" style={delay(2)}>
            {note}
          </p>
        )}
      </div>
      {(href || actions) && (
        <div className="wq-head-actions">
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
      <ol className="wq-crumbs">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className={cn("flex min-w-0 items-center gap-2", last && "min-w-0 flex-1")}>
              {item.href && !last ? (
                <Link href={item.href} className="inline-flex min-h-8 items-center hover:text-(--wq-ink)">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="truncate text-(--wq-ink)">
                  {item.label}
                </span>
              )}
              {!last && (
                <span aria-hidden className="wq-crumb-sep">
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Page header: quiet breadcrumbs and the title, on a stone band when it's a
 *  collection (`band`), like a campaign card at the top of the rack. */
export function PageHead({
  kicker,
  title,
  note,
  crumbs,
  children,
  align = "center",
  band,
  className,
}: {
  kicker?: string;
  title: string;
  note?: ReactNode;
  crumbs?: { label: string; href?: string }[];
  children?: ReactNode;
  align?: "center" | "start";
  /** Set the title on a stone panel. */
  band?: boolean;
  className?: string;
}) {
  return (
    <header className={cn("wq-pagehead", className)} data-align={align} data-band={band || undefined}>
      {crumbs && <Crumbs items={crumbs} className="wq-pagehead-crumbs" />}
      <div className="wq-pagehead-panel">
        {kicker && <Kicker>{kicker}</Kicker>}
        <h1 className="wq-h1 text-balance">{title}</h1>
        {note && <div className="wq-note">{note}</div>}
        {children}
      </div>
    </header>
  );
}

// ─── Commerce ───────────────────────────────────────────────────────────────

export function Price({
  price,
  compareAt,
  size = "md",
  save = true,
  from,
  className,
}: {
  price: number;
  compareAt?: number | null;
  size?: "sm" | "md" | "lg" | "xl";
  /** Show "وفّر X" (the real amount) after the prices. */
  save?: boolean;
  /** Prefix "من" (wholesale tiers start lower). */
  from?: boolean;
  className?: string;
}) {
  const off = discountPercent(price, compareAt);
  return (
    <p className={cn("wq-pricebox", className)} data-size={size}>
      {off > 0 && (
        <s className="wq-was">
          <span className="sr-only">{st("السعر قبل الخصم:")}{" "}</span>
          {formatPrice(compareAt!)}
        </s>
      )}
      <span className={cn("wq-price", off > 0 && "wq-price--sale")}>
        {off > 0 && <span className="sr-only">{st("السعر بعد الخصم:")}{" "}</span>}
        {from && st("من ")}
        {formatPrice(price)}
      </span>
      {off > 0 && save && <span className="wq-save">{st("وفّر {0}", formatPrice(compareAt! - price))}</span>}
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
          <Star key={i} className={cn(size === "sm" ? "size-3" : "size-4", i <= full ? "fill-(--wq-star) text-(--wq-star)" : "fill-transparent text-(--wq-ink-3)")} strokeWidth={1.25} />
        ))}
      </span>
      {count !== undefined && (
        <span aria-hidden className={cn("wq-num text-(--wq-ink-2)", size === "sm" ? "text-xs" : "text-sm")}>
          ({num(count)})
        </span>
      )}
    </span>
  );
}

/** The piece's colors as small dots, painted from the colors' own names. */
export function Swatches({ colors, max = 5, className }: { colors: string[]; max?: number; className?: string }) {
  if (isVariety(colors)) return null;
  const known = colors.map((c) => ({ label: c, fill: swatchFill(c) })).filter((c) => c.fill);
  if (known.length === 0) return null;
  const shown = known.slice(0, max);
  const rest = colors.length - shown.length;
  return (
    <span className={cn("wq-swatches", className)}>
      <span className="sr-only">
        {st("الألوان المتاحة")}: {colors.join("، ")}
      </span>
      {shown.map((c) => (
        <span key={c.label} aria-hidden title={c.label} className="wq-swatch" style={{ background: c.fill! }} />
      ))}
      {rest > 0 && (
        <span aria-hidden className="wq-num text-[0.6875rem] text-(--wq-ink-2)">
          +{num(rest)}
        </span>
      )}
    </span>
  );
}

/** "متوفر وجاهز للشحن" / "قطع قليلة" / "نفد" from real stock, after a dot. */
export function StockLine({ stock, count, className }: { stock: number; /** Show the real units left. */ count?: boolean; className?: string }) {
  if (stock <= 0)
    return (
      <p className={cn("wq-stock", className)} data-level="out">
        {st("نفدت الكمية حاليًا")}
      </p>
    );
  if (stock <= 5)
    return (
      <p className={cn("wq-stock", className)} data-level="low">
        {st("كمية قليلة")}
        {count ? st(" — باقي {0} بس", num(stock)) : ""}
      </p>
    );
  return (
    <p className={cn("wq-stock", className)} data-level="ok">
      {st("متوفر وجاهز للشحن")}
    </p>
  );
}

/** Product photo filling its plate; without one, a quiet bag. */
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
      <span aria-hidden className="absolute inset-0 grid place-items-center text-(--wq-ink-3)">
        <ShoppingBag className="size-[22%] min-w-6 max-w-12" strokeWidth={1} />
      </span>
    );
  }
  return <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={cn(fit === "contain" ? "object-contain p-[6%]" : "object-cover", className)} />;
}

/** Category photo, or its initial set large. */
export function CategoryArt({ name, image, sizes, className, priority }: { name: string; image: string | null; sizes: string; className?: string; priority?: boolean }) {
  if (image) return <Image src={image} alt="" fill sizes={sizes} priority={priority} className={cn("object-cover", className)} />;
  return (
    <span aria-hidden className="wq-monogram absolute inset-0">
      {[...name.trim()][0]}
    </span>
  );
}

// ─── States ─────────────────────────────────────────────────────────────────

export function Empty({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-16 text-center sm:py-24", className)}>
      <span className="wq-empty-icon">{icon}</span>
      <h2 className="wq-h3 mt-6">{title}</h2>
      {description && <p className="mt-3 max-w-md text-[0.9375rem] leading-7 text-(--wq-ink-2)">{description}</p>}
      {action && <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

/** Quiet note (guidance, delivery notes). */
export function Note({ icon, children, className }: { icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("wq-notebox", className)}>
      <span className="mt-0.5 shrink-0 text-(--wq-ink-2) [&_svg]:size-[1.125rem]">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
