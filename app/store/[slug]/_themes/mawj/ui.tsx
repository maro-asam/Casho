// ─────────────────────────────────────────────────────────────────────────────
//  Casho Mawj theme — UI primitives (server-safe, no hooks): the wave line,
//  and the shop's buttons, heads and commerce bits
// ─────────────────────────────────────────────────────────────────────────────

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ComponentProps, ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ShoppingBag, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { FEATURE_LABEL, discountPercent } from "../shared/commerce";
import { mawjDisplay } from "./fonts";
import { isVariety, swatchFill } from "./lib/mawj";
import { formatPrice, lazyStoreIntl, st } from "@/lib/i18n/storefront";

/** Classes for portal content (drawers, dialogs, sheets) — they render outside
 *  the store root, so they carry the theme scope and its display face. */
export const MW_PORTAL = `store-theme-root theme-mawj mw-portal ${mawjDisplay.variable}`;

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

// ─── The breeze ─────────────────────────────────────────────────────────────

/** The wave line — Mawj's one mark: a soft stroke in the accent under a
 *  title, along the hero's edge and over the footer. Purely decorative. */
export function Wave({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 120 12" preserveAspectRatio="none" className={cn("mw-wave", className)} style={style}>
      <path d="M1 7 C 11 1, 21 1, 31 6 S 51 11, 61 6 S 81 1, 91 6 S 111 11, 119 5" />
    </svg>
  );
}

/** A full-width wave edge between two bands: the next band's color rising in
 *  a gentle swell, so sections meet like water on sand. */
export function WaveEdge({ className, flip }: { className?: string; flip?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 40" preserveAspectRatio="none" className={cn("mw-wave-edge", flip && "mw-wave-edge--flip", className)}>
      <path d="M0 22 C 180 4, 360 4, 540 18 S 900 38, 1080 22 S 1320 6, 1440 16 L 1440 40 L 0 40 Z" />
    </svg>
  );
}

/** One wave period (1440 wide) drawn twice, so a layer slid by half its width
 *  lines up with itself and can drift forever. Crest, trough, crest, trough. */
const SEA_PATHS = [
  "M0 34 C 240 6, 480 6, 720 34 S 1200 62, 1440 34 S 1920 6, 2160 34 S 2640 62, 2880 34 V80 H0 Z",
  "M0 46 C 240 62, 480 62, 720 46 S 1200 22, 1440 46 S 1920 62, 2160 46 S 2640 22, 2880 46 V80 H0 Z",
  "M0 60 C 240 48, 480 48, 720 60 S 1200 72, 1440 60 S 1920 48, 2160 60 S 2640 72, 2880 60 V80 H0 Z",
];

/** The sea — Mawj's signature: three layers of waves at a band's edge, the
 *  back two in the sea (the accent) and the front one in the color of what
 *  comes next (`--mw-sea-to`, the page by default), drifting slowly at
 *  different speeds (still when motion is off). `flip` hangs it from the top
 *  of a band instead. Purely decorative. */
export function Sea({ className, flip, style }: { className?: string; flip?: boolean; style?: CSSProperties }) {
  return (
    <div aria-hidden className={cn("mw-sea", flip && "mw-sea--flip", className)} style={style}>
      {SEA_PATHS.map((d, i) => (
        <svg key={i} viewBox="0 0 2880 80" preserveAspectRatio="none" className="mw-sea-layer" data-layer={i}>
          <path d={d} />
        </svg>
      ))}
    </div>
  );
}

/** A small scallop shell — the second mark, beside labels and on stamps. */
export function Shell({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cn("mw-shell-mark", className)}>
      <path d="M12 20.5 6 17.2C3.6 13.6 4 8 8.2 5c2.3-1.6 5.3-1.6 7.6 0 4.2 3 4.6 8.6 2.2 12.2Z" />
      <path d="M12 20.5 8.4 5.4M12 20.5V4.2M12 20.5l3.6-15.1M12 20.5 5.3 9.6M12 20.5l6.7-10.9M10 21.5h4" />
    </svg>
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
  return cn("mw-btn", `mw-btn--${variant}`, size !== "md" && `mw-btn--${size}`, full && "mw-btn--full", icon && "mw-btn--icon", className);
}

/** Chevron toward the reading end. */
export function Chevron({ className }: { className?: string }) {
  return <ChevronLeft aria-hidden className={cn("size-[1em] shrink-0 ltr:rotate-180", className)} />;
}

/** Arrow toward the reading end; travels a little when its link is hovered. */
export function Arrow({ className }: { className?: string }) {
  return <ArrowLeft aria-hidden className={cn("mw-arrow ltr:rotate-180", className)} />;
}

/** Text link whose underline draws in from the start on hover. */
export function TextLink({ href, children, className, arrow = true }: { href: string; children: ReactNode; className?: string; arrow?: boolean }) {
  return (
    <Link href={href} className={cn("mw-link", className)}>
      <span className="mw-underline">{children}</span>
      {arrow && <Arrow />}
    </Link>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────

export function Wrap({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mw-wrap", className)} {...props} />;
}

/** A full-bleed band: the page, the mist band (the secondary mixed into the
 *  page), or ink (the primary deepened, light text). */
export function Band({ tone = "page", className, ...props }: ComponentProps<"section"> & { tone?: "page" | "alt" | "ink" }) {
  return <section data-tone={tone} className={cn("mw-band", className)} {...props} />;
}

/** A small label over a title, in the sea, after a shell. */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("mw-kicker", className)}>
      <Shell />
      {children}
    </p>
  );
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
    <header className={cn("mw-head", className)} data-align={align}>
      <div className="mw-head-copy">
        {kicker && <Kicker className="mw-reveal">{kicker}</Kicker>}
        <h2 className="mw-h2 mw-reveal text-balance" style={delay(1)}>
          {title}
        </h2>
        <Wave className="mw-head-wave mw-reveal" style={delay(1)} />
        {note && (
          <p className="mw-note mw-reveal text-balance" style={delay(2)}>
            {note}
          </p>
        )}
      </div>
      {(href || actions) && (
        <div className="mw-head-actions">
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
      <ol className="mw-crumbs">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className={cn("flex min-w-0 items-center gap-2", last && "min-w-0 flex-1")}>
              {item.href && !last ? (
                <Link href={item.href} className="inline-flex min-h-8 items-center hover:text-(--mw-ink)">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="truncate text-(--mw-ink)">
                  {item.label}
                </span>
              )}
              {!last && (
                <span aria-hidden className="mw-crumb-sep">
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
    <header className={cn("mw-pagehead", className)} data-align={align} data-band={band || undefined}>
      {crumbs && <Crumbs items={crumbs} className="mw-pagehead-crumbs" />}
      <div className="mw-pagehead-panel">
        {kicker && <Kicker>{kicker}</Kicker>}
        <h1 className="mw-h1 text-balance">{title}</h1>
        {note && <div className="mw-note">{note}</div>}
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
    <p className={cn("mw-pricebox", className)} data-size={size}>
      {off > 0 && (
        <s className="mw-was">
          <span className="sr-only">{st("السعر قبل الخصم:")}{" "}</span>
          {formatPrice(compareAt!)}
        </s>
      )}
      <span className={cn("mw-price", off > 0 && "mw-price--sale")}>
        {off > 0 && <span className="sr-only">{st("السعر بعد الخصم:")}{" "}</span>}
        {from && st("من ")}
        {formatPrice(price)}
      </span>
      {off > 0 && save && <span className="mw-save">{st("وفّر {0}", formatPrice(compareAt! - price))}</span>}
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
          <Star key={i} className={cn(size === "sm" ? "size-3" : "size-4", i <= full ? "fill-(--mw-star) text-(--mw-star)" : "fill-transparent text-(--mw-ink-3)")} strokeWidth={1.25} />
        ))}
      </span>
      {count !== undefined && (
        <span aria-hidden className={cn("mw-num text-(--mw-ink-2)", size === "sm" ? "text-xs" : "text-sm")}>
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
    <span className={cn("mw-swatches", className)}>
      <span className="sr-only">
        {st("الألوان المتاحة")}: {colors.join("، ")}
      </span>
      {shown.map((c) => (
        <span key={c.label} aria-hidden title={c.label} className="mw-swatch" style={{ background: c.fill! }} />
      ))}
      {rest > 0 && (
        <span aria-hidden className="mw-num text-[0.6875rem] text-(--mw-ink-2)">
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
      <p className={cn("mw-stock", className)} data-level="out">
        {st("نفدت الكمية حاليًا")}
      </p>
    );
  if (stock <= 5)
    return (
      <p className={cn("mw-stock", className)} data-level="low">
        {st("كمية قليلة")}
        {count ? st(" — باقي {0} بس", num(stock)) : ""}
      </p>
    );
  return (
    <p className={cn("mw-stock", className)} data-level="ok">
      {st("متوفر وجاهز للشحن")}
    </p>
  );
}

/** Product picture on its plate — whole by default, since the store designs
 *  its product art with words inside; without one, a quiet bag. */
export function PlateImage({
  src,
  sizes,
  priority,
  className,
  alt = "",
  fit = "whole",
}: {
  src: string | null | undefined;
  sizes: string;
  priority?: boolean;
  className?: string;
  alt?: string;
  /** cover fills the plate; contain floats it with room; whole shows all of
   *  it edge to edge (designed product art keeps its words at any ratio). */
  fit?: "contain" | "cover" | "whole";
}) {
  if (!src || src.includes("product-placeholder")) {
    return (
      <span aria-hidden className="absolute inset-0 grid place-items-center text-(--mw-ink-3)">
        <ShoppingBag className="size-[22%] min-w-6 max-w-12" strokeWidth={1} />
      </span>
    );
  }
  return <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={cn(fit === "contain" ? "object-contain p-[6%]" : fit === "whole" ? "object-contain" : "object-cover", className)} />;
}

/** Category photo, or its initial set large. */
export function CategoryArt({ name, image, sizes, className, priority }: { name: string; image: string | null; sizes: string; className?: string; priority?: boolean }) {
  if (image) return <Image src={image} alt="" fill sizes={sizes} priority={priority} className={cn("object-cover", className)} />;
  return (
    <span aria-hidden className="mw-monogram absolute inset-0">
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
      <span className="mw-empty-icon">{icon}</span>
      <h2 className="mw-h3 mt-6">{title}</h2>
      {description && <p className="mt-3 max-w-md text-[0.9375rem] leading-7 text-(--mw-ink-2)">{description}</p>}
      {action && <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

/** Quiet note (guidance, delivery notes). */
export function Note({ icon, children, className }: { icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("mw-notebox", className)}>
      <span className="mt-0.5 shrink-0 text-(--mw-ink-2) [&_svg]:size-[1.125rem]">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
