// ─────────────────────────────────────────────────────────────────────────────
//  Casho Farha theme — UI primitives (server-safe, no hooks): the ribbon, the
//  bow, the gift tag, and the shop's buttons, heads and commerce bits
// ─────────────────────────────────────────────────────────────────────────────

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ComponentProps, ReactNode } from "react";
import { ArrowLeft, ChevronLeft, Gift, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { FEATURE_LABEL, discountPercent } from "../shared/commerce";
import { farhaDisplay, farhaHand } from "./fonts";
import { isVariety, swatchFill } from "./lib/farha";
import { GIFT_FROM_KEY, GIFT_MESSAGE_KEY, GIFT_TO_KEY } from "@/lib/orders/account-fields";
import { formatPrice, lazyStoreIntl, st } from "@/lib/i18n/storefront";

/** Classes for portal content (drawers, dialogs, sheets) — they render outside
 *  the store root, so they carry the theme scope and its display fonts. */
export const FR_PORTAL = `store-theme-root theme-farha fr-portal ${farhaDisplay.variable} ${farhaHand.variable}`;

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

const GIFT_KEYS = new Set([GIFT_TO_KEY, GIFT_MESSAGE_KEY, GIFT_FROM_KEY]);

/** A cart line's options, with its gift card (if any) set apart. */
export function splitGiftCard(features: Record<string, string> | null | undefined) {
  const entries = Object.entries(features ?? {});
  const rest = entries.filter(([k]) => !GIFT_KEYS.has(k));
  const f = features ?? {};
  const card = f[GIFT_TO_KEY] || f[GIFT_MESSAGE_KEY] || f[GIFT_FROM_KEY] ? { to: f[GIFT_TO_KEY] ?? "", message: f[GIFT_MESSAGE_KEY] ?? "", from: f[GIFT_FROM_KEY] ?? "" } : null;
  return { rest, card };
}

/** The gift card on a cart line: a folded note in the hand face. */
export function GiftCardLine({ card, className }: { card: { to: string; message: string; from: string }; className?: string }) {
  return (
    <div className={cn("fr-cardline", className)}>
      <Gift aria-hidden className="fr-cardline-icon" />
      <div className="min-w-0">
        <p className="fr-cardline-label">{st("كارت الإهداء")}</p>
        {card.to && <p className="fr-hand text-[0.95rem]">{st("إلى {0}", card.to)}</p>}
        {card.message && <p className="fr-hand fr-cardline-msg">«{card.message}»</p>}
        {card.from && <p className="fr-hand text-[0.95rem]">{st("من {0}", card.from)}</p>}
      </div>
    </div>
  );
}

// ─── The wrapping ───────────────────────────────────────────────────────────

/** A satin ribbon: a band in the merchant's accent with a sheen down its
 *  length and a fine stitch. Purely decorative. */
export function Ribbon({ dir = "h", className, style }: { dir?: "h" | "v"; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("fr-ribbon", dir === "v" ? "fr-ribbon--v" : "fr-ribbon--h", className)} style={style} />;
}

/** The bow: two loops, the knot and two tails, filled from the ribbon's
 *  tones (no gradients, so any number can share a page). */
export function Bow({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 200 150" className={cn("fr-bow", className)} style={style}>
      <path className="fr-bow-tail" d="M95 62 C 86 84, 70 110, 55 142 L 71 134 L 80 148 C 89 118, 97 92, 106 66 Z" />
      <path className="fr-bow-tail" d="M105 62 C 114 84, 130 110, 145 142 L 129 134 L 120 148 C 111 118, 103 92, 94 66 Z" />
      <path className="fr-bow-loop" d="M100 55 C 80 22, 34 2, 16 24 C 2 42, 30 72, 100 62 Z" />
      <path className="fr-bow-loop" d="M100 55 C 120 22, 166 2, 184 24 C 198 42, 170 72, 100 62 Z" />
      <path className="fr-bow-fold" d="M100 58 C 80 42, 48 30, 34 36 C 48 46, 72 58, 100 61 Z" />
      <path className="fr-bow-fold" d="M100 58 C 120 42, 152 30, 166 36 C 152 46, 128 58, 100 61 Z" />
      <path className="fr-bow-shine" d="M28 26 C 40 14, 64 18, 84 36" />
      <path className="fr-bow-shine" d="M172 26 C 160 14, 136 18, 116 36" />
      <rect className="fr-bow-knot" x="87" y="44" width="26" height="24" rx="9" />
    </svg>
  );
}

/** A small bow for heads, menus and empty states. */
export function BowMark({ className }: { className?: string }) {
  return <Bow className={cn("fr-bowmark", className)} />;
}

/** Written by hand (Aref Ruqaa): kickers, the tag's "مع حب", the card. */
export function Hand({ children, className, as: As = "span" }: { children: ReactNode; className?: string; as?: "span" | "p" }) {
  return <As className={cn("fr-hand", className)}>{children}</As>;
}

/** The price on a gift tag hung by a string: paper for a full price, the
 *  ribbon's color with the old price above it for a real discount. */
export function PriceTag({ price, compareAt, className }: { price: number; compareAt?: number | null; className?: string }) {
  const off = discountPercent(price, compareAt);
  return (
    <span className={cn("fr-tag", className)} data-sale={off > 0 || undefined}>
      <span className="fr-tag-body">
        {off > 0 && (
          <s className="fr-tag-was">
            <span className="sr-only">{st("السعر قبل الخصم:")}{" "}</span>
            {formatPrice(compareAt!)}
          </s>
        )}
        <span className="fr-tag-price">
          {off > 0 && <span className="sr-only">{st("السعر بعد الخصم:")}{" "}</span>}
          {formatPrice(price)}
        </span>
      </span>
    </span>
  );
}

/** Stagger index for reveal / menu animations. */
export const delay = (d: number) => ({ "--d": d }) as CSSProperties;
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

// ─── Buttons ────────────────────────────────────────────────────────────────

type BtnVariant = "solid" | "outline" | "light" | "ghost-light" | "ghost" | "wa";
type BtnSize = "sm" | "md" | "lg";

/** The house buttons: small tracked labels in a filled ink pill, a hairline
 *  outline, a light pill on photos and a clear one with a white line. The
 *  corners follow the Studio's button setting (`--store-btn-radius`). */
export function btn({
  variant = "solid",
  size = "md",
  full,
  icon,
  className,
}: { variant?: BtnVariant; size?: BtnSize; full?: boolean; icon?: boolean; className?: string } = {}) {
  return cn("fr-btn", `fr-btn--${variant}`, size !== "md" && `fr-btn--${size}`, full && "fr-btn--full", icon && "fr-btn--icon", className);
}

/** Chevron toward the reading end. */
export function Chevron({ className }: { className?: string }) {
  return <ChevronLeft aria-hidden className={cn("size-[1em] shrink-0 ltr:rotate-180", className)} />;
}

/** Arrow toward the reading end; travels a little when its link is hovered. */
export function Arrow({ className }: { className?: string }) {
  return <ArrowLeft aria-hidden className={cn("fr-arrow ltr:rotate-180", className)} />;
}

/** Text link whose underline draws in from the start on hover. */
export function TextLink({ href, children, className, arrow = true }: { href: string; children: ReactNode; className?: string; arrow?: boolean }) {
  return (
    <Link href={href} className={cn("fr-link", className)}>
      <span className="fr-underline">{children}</span>
      {arrow && <Arrow />}
    </Link>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────

export function Wrap({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("fr-wrap", className)} {...props} />;
}

/** A full-bleed band: the white page, the stone band, or ink (dark slate). */
export function Band({ tone = "page", className, ...props }: ComponentProps<"section"> & { tone?: "page" | "alt" | "ink" }) {
  return <section data-tone={tone} className={cn("fr-band", className)} {...props} />;
}

/** The handwritten line over a title, in the ribbon's color. */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("fr-kicker", className)}>{children}</p>;
}

/** Section head: centered under a small bow — the handwritten line, the
 *  title, the note and a "عرض الكل" link under them (the theme's default) —
 *  or on the start with the link on the end, for rails with paddles. */
export function SectionHead({
  kicker,
  title,
  note,
  href,
  linkLabel = st("عرض الكل"),
  align = "center",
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
    <header className={cn("fr-head", className)} data-align={align}>
      <div className="fr-head-copy">
        {align === "center" && <BowMark className="fr-head-bow fr-reveal" />}
        {kicker && <Kicker className="fr-reveal">{kicker}</Kicker>}
        <h2 className="fr-h2 fr-reveal text-balance" style={delay(1)}>
          {title}
        </h2>
        {note && (
          <p className="fr-note fr-reveal text-balance" style={delay(2)}>
            {note}
          </p>
        )}
      </div>
      {(href || actions) && (
        <div className="fr-head-actions">
          {actions}
          {href &&
            (align === "center" ? (
              <TextLink href={href}>{linkLabel}</TextLink>
            ) : (
              <Link href={href} className={btn({ variant: "outline", size: "sm" })}>
                {linkLabel}
              </Link>
            ))}
        </div>
      )}
    </header>
  );
}

export function Crumbs({ items, className }: { items: { label: string; href?: string }[]; className?: string }) {
  return (
    <nav aria-label={st("مسار التصفح")} className={cn("min-w-0", className)}>
      <ol className="fr-crumbs">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className={cn("flex min-w-0 items-center gap-2", last && "min-w-0 flex-1")}>
              {item.href && !last ? (
                <Link href={item.href} className="inline-flex min-h-8 items-center hover:text-(--fr-ink)">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="truncate text-(--fr-ink)">
                  {item.label}
                </span>
              )}
              {!last && (
                <span aria-hidden className="fr-crumb-sep">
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
    <header className={cn("fr-pagehead", className)} data-align={align} data-band={band || undefined}>
      {crumbs && <Crumbs items={crumbs} className="fr-pagehead-crumbs" />}
      <div className="fr-pagehead-panel">
        {kicker && <Kicker>{kicker}</Kicker>}
        <h1 className="fr-h1 text-balance">{title}</h1>
        {note && <div className="fr-note">{note}</div>}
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
    <p className={cn("fr-pricebox", className)} data-size={size}>
      {off > 0 && (
        <s className="fr-was">
          <span className="sr-only">{st("السعر قبل الخصم:")}{" "}</span>
          {formatPrice(compareAt!)}
        </s>
      )}
      <span className={cn("fr-price", off > 0 && "fr-price--sale")}>
        {off > 0 && <span className="sr-only">{st("السعر بعد الخصم:")}{" "}</span>}
        {from && st("من ")}
        {formatPrice(price)}
      </span>
      {off > 0 && save && <span className="fr-save">{st("وفّر {0}", formatPrice(compareAt! - price))}</span>}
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
          <Star key={i} className={cn(size === "sm" ? "size-3" : "size-4", i <= full ? "fill-(--fr-ink) text-(--fr-ink)" : "fill-transparent text-(--fr-ink-3)")} strokeWidth={1.25} />
        ))}
      </span>
      {count !== undefined && (
        <span aria-hidden className={cn("fr-num text-(--fr-ink-2)", size === "sm" ? "text-xs" : "text-sm")}>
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
    <span className={cn("fr-swatches", className)}>
      <span className="sr-only">
        {st("الألوان المتاحة")}: {colors.join("، ")}
      </span>
      {shown.map((c) => (
        <span key={c.label} aria-hidden title={c.label} className="fr-swatch" style={{ background: c.fill! }} />
      ))}
      {rest > 0 && (
        <span aria-hidden className="fr-num text-[0.6875rem] text-(--fr-ink-2)">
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
      <p className={cn("fr-stock", className)} data-level="out">
        {st("نفدت الكمية حاليًا")}
      </p>
    );
  if (stock <= 5)
    return (
      <p className={cn("fr-stock", className)} data-level="low">
        {st("كمية قليلة")}
        {count ? st(" — باقي {0} بس", num(stock)) : ""}
      </p>
    );
  return (
    <p className={cn("fr-stock", className)} data-level="ok">
      {st("متوفر وجاهز للشحن")}
    </p>
  );
}

/** Product photo filling its plate; without one, a quiet gift box. */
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
      <span aria-hidden className="absolute inset-0 grid place-items-center text-(--fr-ink-3)">
        <Gift className="size-[22%] min-w-6 max-w-12" strokeWidth={1} />
      </span>
    );
  }
  return <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={cn(fit === "contain" ? "object-contain p-[6%]" : "object-cover", className)} />;
}

/** Category photo, or its initial set large. */
export function CategoryArt({ name, image, sizes, className, priority }: { name: string; image: string | null; sizes: string; className?: string; priority?: boolean }) {
  if (image) return <Image src={image} alt="" fill sizes={sizes} priority={priority} className={cn("object-cover", className)} />;
  return (
    <span aria-hidden className="fr-monogram absolute inset-0">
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
      <span className="fr-empty-icon">{icon}</span>
      <h2 className="fr-h3 mt-6">{title}</h2>
      {description && <p className="mt-3 max-w-md text-[0.9375rem] leading-7 text-(--fr-ink-2)">{description}</p>}
      {action && <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

/** Quiet note (guidance, delivery notes). */
export function Note({ icon, children, className }: { icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("fr-notebox", className)}>
      <span className="mt-0.5 shrink-0 text-(--fr-ink-2) [&_svg]:size-[1.125rem]">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
