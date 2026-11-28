"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, MessageCircle, Search, ShoppingBag, X } from "lucide-react";
import { Dialog } from "radix-ui";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { StoreShell } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { openCart } from "../../shared/cart-events";
import { getSocialLinks, whatsappHref } from "../../shared/social";
import { isActivePath, useStorePath } from "../../shared/store-path";
import { useCartCount } from "../../shared/use-cart-count";
import CartDrawer from "../cart/CartDrawer";
import { openSearch } from "../lib/events";
import QuickView from "../product/QuickView";
import { Arrow, MS_PORTAL, CategoryArt, num, num2, stagger } from "../ui";
import Announcement from "./Announcement";
import { AppearanceScript, AppearanceSegments, AppearanceToggle } from "./AppearanceToggle";
import SearchSheet from "./SearchSheet";
import StoreMark from "./StoreMark";
import { st } from "@/lib/i18n/storefront";

const MEGA_ID = "ms-mega";
/** Sections that get their own link in the bar; the rest live in the panel. */
const BAR_LINKS = 4;

/** Studio "navbar" setting:
 *  default  — the mark on the start, the links beside it on one bar (theme default)
 *  centered — the mark in the middle, the links on a row under it
 *  compact  — the mark, a wide search field and the icons; every link in the menu */
type Variant = "default" | "centered" | "compact";
const variantOf = (v: StoreShell["navbarVariant"]): Variant => (v === "centered" || v === "allaia" ? "centered" : v === "compact" ? "compact" : "default");

function Count({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span key={n} aria-hidden className="ms-count ms-bump">
      {num(Math.min(n, 99))}
    </span>
  );
}

export default function MarsamHeader({ shell }: { shell: StoreShell }) {
  const variant = variantOf(shell.navbarVariant);
  const path = useStorePath(shell.slug);
  const bag = useCartCount(shell.slug);
  const [mega, setMega] = useState(false);
  const [menu, setMenu] = useState(false);
  const [stuck, setStuck] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const url = (p: string) => buildStoreUrl(shell.slug, p);
  const wa = whatsappHref(shell.contact.whatsapp);
  const socials = getSocialLinks(shell.contact);

  const shelves = shell.categories.filter((c) => c.productCount > 0);
  const barLinks = shelves.slice(0, BAR_LINKS);
  const quick = [
    { href: "/products?sort=newest", label: st("وصل جديد") },
    { href: "/products?featured=true", label: st("المختارات") },
    { href: "/categories", label: st("كل الأقسام") },
    { href: "/track", label: st("تتبّع طلبك") },
  ];
  const house = [
    { href: "/about", label: st("عن {0}", shell.name) },
    { href: "/contact", label: st("تواصل معانا") },
  ];

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close everything on navigation (adjust state while rendering, not in an effect).
  const [prevPath, setPrevPath] = useState(path);
  if (prevPath !== path) {
    setPrevPath(path);
    setMega(false);
    setMenu(false);
  }

  useEffect(() => {
    if (!mega) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMega(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mega]);

  const hover = useCallback((open: boolean) => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setMega(open), open ? 120 : 220);
  }, []);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const links = (
    <ul className="ms-navlinks">
      <li onMouseEnter={() => hover(false)}>
        <Link href={url("/products")} aria-current={path === "/products" ? "page" : undefined} className="ms-navlink">
          {st("المتجر")}
        </Link>
      </li>
      {shelves.length > 0 && (
        <li>
          <button type="button" aria-expanded={mega} aria-controls={MEGA_ID} onClick={() => setMega((v) => !v)} onMouseEnter={() => hover(true)} className="ms-navlink">
            {st("الأقسام")}
            <ChevronDown aria-hidden className="ms-navchev" />
          </button>
        </li>
      )}
      {barLinks.map((c) => (
        <li key={c.id} onMouseEnter={() => hover(false)}>
          <Link href={url(`/categories/${c.slug}`)} aria-current={isActivePath(path, `/categories/${c.slug}`) ? "page" : undefined} className="ms-navlink">
            {c.name}
          </Link>
        </li>
      ))}
      <li onMouseEnter={() => hover(false)}>
        <Link href={url("/products?sort=newest")} className="ms-navlink">
          {st("الجديد")}
        </Link>
      </li>
    </ul>
  );

  return (
    <>
      <AppearanceScript />
      <Announcement text={shell.announcementText} />
      <header
        className="ms-header"
        data-variant={variant}
        data-stuck={stuck}
        data-open={mega}
        onMouseLeave={() => hover(false)}
        onBlur={(e) => {
          if (mega && !e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(false);
        }}
      >
        <div className="ms-header-bar">
          <div className="ms-wrap ms-header-inner">
            <div className="ms-hs">
              <button type="button" onClick={() => setMenu(true)} aria-label={st("القائمة")} aria-haspopup="dialog" className={cn("ms-icon -ms-2", variant !== "compact" && "lg:hidden")}>
                <Menu />
              </button>
              {variant === "centered" && (
                <button type="button" onClick={openSearch} aria-label={st("البحث")} className="ms-icon -ms-2 max-lg:hidden">
                  <Search />
                </button>
              )}
            </div>

            <StoreMark shell={shell} className="ms-hm" />

            {variant === "default" && (
              <nav aria-label={st("القائمة الرئيسية")} className="ms-hn">
                {links}
              </nav>
            )}

            {variant === "compact" && (
              <button type="button" onClick={openSearch} className="ms-hsearch">
                <Search aria-hidden />
                <span>{st("دوّر على خدمة، قالب، تصميم…")}</span>
                <kbd dir="ltr">⌘K</kbd>
              </button>
            )}

            <div className="ms-he">
              <button type="button" onClick={openSearch} aria-label={st("البحث")} className={cn("ms-icon", variant !== "default" && "lg:hidden")}>
                <Search />
              </button>
              <AppearanceToggle className="max-lg:hidden" />
              <button type="button" onClick={openCart} aria-label={bag > 0 ? st("السلة، فيها {0}", num(bag)) : st("السلة")} aria-haspopup="dialog" className="ms-bagbtn">
                <ShoppingBag aria-hidden />
                <span className="max-sm:hidden">{st("السلة")}</span>
                <Count n={bag} />
              </button>
            </div>
          </div>
        </div>

        {variant === "centered" && (
          <nav aria-label={st("القائمة الرئيسية")} className="ms-header-nav max-lg:hidden">
            <div className="ms-wrap">{links}</div>
          </nav>
        )}

        {/* The sections panel (desktop): the layers list — every section as a numbered layer with its thumbnail — then a promo frame. */}
        {shelves.length > 0 && variant !== "compact" && (
          <div id={MEGA_ID} className="ms-mega max-lg:hidden" data-open={mega} inert={!mega} onMouseEnter={() => hover(true)}>
            <div className="ms-wrap ms-mega-inner">
              <div className="min-w-0">
                <p className="ms-framelabel" style={stagger(0)}>
                  <span aria-hidden className="ms-framelabel-hash">#</span>
                  {st("الأقسام")}
                </p>
                <ul className="ms-mega-grid">
                  {shelves.slice(0, 8).map((c, i) => (
                    <li key={c.id} style={stagger(i + 1)}>
                      <Link href={url(`/categories/${c.slug}`)} className="ms-mega-item group">
                        <span className="ms-num ms-mega-n">{num2(i + 1)}</span>
                        <span className="ms-mega-thumb">
                          <CategoryArt name={c.name} image={c.image} sizes="72px" className="ms-zoom" />
                        </span>
                        <span className="min-w-0">
                          <span className="ms-display block truncate text-[1rem] text-(--ms-ink)">{c.name}</span>
                          <span className="ms-mono block text-[0.6875rem] text-(--ms-ink-3)">{st("{0} منتج", num(c.productCount))}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2" style={stagger(9)}>
                  {quick.map((l) => (
                    <Link key={l.href} href={url(l.href)} className="ms-link text-sm">
                      <span className="ms-underline">{l.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
              {shell.banner && (
                <BannerLink banner={shell.banner} storeSlug={shell.slug} className="ms-mega-promo group" aria-label={shell.banner.title}>
                  <BannerImage banner={shell.banner} sizes="22rem" className="ms-zoom object-cover" />
                  <span aria-hidden className="ms-shade" />
                  <span className="ms-mega-promo-copy">
                    <span className="ms-display block text-xl leading-snug">{shell.banner.title}</span>
                    {shell.banner.link && <span className="mt-2 inline-flex items-center gap-1 text-xs">{shell.banner.cta} ›</span>}
                  </span>
                </BannerLink>
              )}
            </div>
          </div>
        )}
      </header>
      <div aria-hidden className="ms-mega-scrim max-lg:hidden" data-open={mega} onMouseEnter={() => hover(false)} onClick={() => setMega(false)} />

      {/* The menu: a drawer from the start on phones (and every size on compact). */}
      <Dialog.Root open={menu} onOpenChange={setMenu}>
        <Dialog.Portal>
          <Dialog.Overlay className={cn(MS_PORTAL, "ms-scrim fixed inset-0 z-50")} />
          <Dialog.Content dir={shell.dir} aria-describedby={undefined} className={cn(MS_PORTAL, "ms-drawer ms-drawer--start fixed inset-y-0 start-0 z-50 flex w-[min(92vw,24rem)] flex-col bg-(--ms-sheet) outline-none")}>
            <Dialog.Title className="sr-only">{st("القائمة")}</Dialog.Title>
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-(--ms-line) px-5">
              <StoreMark shell={shell} max={36} onClick={() => setMenu(false)} />
              <Dialog.Close className="ms-icon -me-2" aria-label={st("إغلاق القائمة")}>
                <X />
              </Dialog.Close>
            </div>
            <div className="ms-stagger flex-1 overflow-y-auto overscroll-contain px-5 py-5">
              <ul className="ms-menu-big">
                <li style={stagger(0)}>
                  <Link href={url("/products")} onClick={() => setMenu(false)}>
                    <span className="min-w-0 flex-1">{st("كل المنتجات")}</span>
                    <Arrow />
                  </Link>
                </li>
                {shelves.map((c, i) => (
                  <li key={c.id} style={stagger(i + 1)}>
                    <Link href={url(`/categories/${c.slug}`)} onClick={() => setMenu(false)}>
                      <span className="ms-mega-thumb ms-mega-thumb--xs">
                        <CategoryArt name={c.name} image={c.image} sizes="40px" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <Arrow />
                    </Link>
                  </li>
                ))}
              </ul>
              <hr className="ms-rule my-6" />
              <ul className="ms-menu-small" style={stagger(shelves.length + 1)}>
                {[...quick, ...house].map((l) => (
                  <li key={l.href}>
                    <Link href={url(l.href)} onClick={() => setMenu(false)}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-8 space-y-5" style={stagger(shelves.length + 2)}>
                <AppearanceSegments />
                {(wa || socials.length > 0) && (
                  <div className="flex items-center gap-1">
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={st("واتساب")} className="ms-icon -ms-2">
                        <MessageCircle />
                      </a>
                    )}
                    {socials.map(({ label, href, Icon }) => (
                      <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="ms-icon">
                        <Icon aria-hidden className="size-5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <CartDrawer storeSlug={shell.slug} dir={shell.dir} />
      <QuickView storeSlug={shell.slug} dir={shell.dir} />
      <SearchSheet shell={shell} />
    </>
  );
}
