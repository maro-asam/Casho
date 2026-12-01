"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, Menu, MessageCircle, Search, ShoppingBag, X } from "lucide-react";
import { Dialog } from "radix-ui";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { cn } from "@/lib/utils";
import type { StoreShell } from "../../types";
import { BannerImage, BannerLink } from "../../shared/banner";
import { openCart } from "../../shared/cart-events";
import { useLocalList } from "../../shared/local-list";
import { getSocialLinks, whatsappHref } from "../../shared/social";
import { isActivePath, useStorePath } from "../../shared/store-path";
import { useCartCount } from "../../shared/use-cart-count";
import CartDrawer from "../cart/CartDrawer";
import WishlistDrawer from "../cart/WishlistDrawer";
import { openSearch, openWishlist, wishKey } from "../lib/events";
import QuickView from "../product/QuickView";
import { policyPath } from "@/lib/store-policies";
import { Arrow, CategoryArt, HD_PORTAL, num, stagger } from "../ui";
import Announcement from "./Announcement";
import { AppearanceSegments, AppearanceToggle } from "./AppearanceToggle";
import SearchSheet from "./SearchSheet";
import StoreMark from "./StoreMark";
import { st } from "@/lib/i18n/storefront";

const MEGA_ID = "hd-mega";
/** Collections that get their own link in the bar; the rest live in the panel. */
const BAR_LINKS = 4;

/** Studio "navbar" setting:
 *  centered — the fashion house: the mark in the middle with the links split
 *             around it, a slim service row above (theme default)
 *  default  — the mark on the start, the links beside it on one bar
 *  compact  — the mark, a wide search field and the icons; every link in the menu */
type Variant = "default" | "centered" | "compact";
const variantOf = (v: StoreShell["navbarVariant"]): Variant => (v === "default" ? "default" : v === "compact" ? "compact" : "centered");

function Count({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span key={n} aria-hidden className="hd-count hd-bump">
      {num(Math.min(n, 99))}
    </span>
  );
}

export default function HendamHeader({ shell }: { shell: StoreShell }) {
  const variant = variantOf(shell.navbarVariant);
  const path = useStorePath(shell.slug);
  const bag = useCartCount(shell.slug);
  const wish = useLocalList(wishKey(shell.slug), 60).list.length;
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
    { href: "/products?sort=newest", label: st("وصل حديثًا") },
    { href: "/products?featured=true", label: st("مختارات المتجر") },
    { href: "/categories", label: st("كل الأقسام") },
    { href: "/track", label: st("تتبّع طلبك") },
  ];
  const returns = shell.policies.find((p) => p.type === "returns");
  const service = [{ href: "/track", label: st("تتبّع طلبك") }, ...(returns ? [{ href: policyPath("returns"), label: returns.short }] : []), { href: "/contact", label: st("خدمة العملاء") }];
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

  const megaTrigger = shelves.length > 0 && (
    <button type="button" aria-expanded={mega} aria-controls={MEGA_ID} onClick={() => setMega((v) => !v)} onMouseEnter={() => hover(true)} className="hd-navlink" data-menu>
      {st("الأقسام")}
    </button>
  );
  const items = [
    <li key="new" onMouseEnter={() => hover(false)}>
      <Link href={url("/products?sort=newest")} className="hd-navlink">
        {st("الجديد")}
      </Link>
    </li>,
    ...(megaTrigger ? [<li key="mega">{megaTrigger}</li>] : []),
    ...barLinks.map((c) => (
      <li key={c.id} onMouseEnter={() => hover(false)}>
        <Link href={url(`/categories/${c.slug}`)} aria-current={isActivePath(path, `/categories/${c.slug}`) ? "page" : undefined} className="hd-navlink">
          {c.name}
        </Link>
      </li>
    )),
    <li key="all" onMouseEnter={() => hover(false)}>
      <Link href={url("/products")} aria-current={path === "/products" ? "page" : undefined} className="hd-navlink">
        {st("كل القطع")}
      </Link>
    </li>,
  ];
  const half = Math.ceil(items.length / 2);
  const links = <ul className="hd-navlinks">{items}</ul>;

  return (
    <>
      <Announcement text={shell.announcementText} />
      <header
        className="hd-header"
        data-variant={variant}
        data-stuck={stuck}
        data-open={mega}
        onMouseLeave={() => hover(false)}
        onBlur={(e) => {
          if (mega && !e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(false);
        }}
      >
        {variant === "centered" && (
          <div className="hd-service max-lg:hidden">
            <div className="hd-wrap hd-service-inner">
              <ul className="flex items-center gap-6">
                {service.map((l) => (
                  <li key={l.href}>
                    <Link href={url(l.href)} className="hd-service-link">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="flex items-center gap-1">
                {socials.map(({ label, href, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="hd-icon hd-icon--sm">
                    <Icon aria-hidden />
                  </a>
                ))}
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={st("واتساب")} className="hd-icon hd-icon--sm">
                    <MessageCircle />
                  </a>
                )}
                <AppearanceToggle className="hd-icon--sm" />
              </div>
            </div>
          </div>
        )}
        <div className="hd-header-bar">
          <div className="hd-wrap hd-header-inner">
            <div className="hd-hs">
              <button type="button" onClick={() => setMenu(true)} aria-label={st("القائمة")} aria-haspopup="dialog" className={cn("hd-icon -ms-2", variant !== "compact" && "lg:hidden")}>
                <Menu />
              </button>
              {variant !== "compact" && (
                <button type="button" onClick={openSearch} aria-label={st("البحث")} className={cn("hd-icon", variant === "default" && "lg:hidden")}>
                  <Search />
                </button>
              )}
            </div>

            {variant === "centered" && (
              <nav aria-label={st("القائمة الرئيسية")} className="hd-hn hd-hn--a max-lg:hidden">
                <ul className="hd-navlinks">{items.slice(0, half)}</ul>
              </nav>
            )}

            <StoreMark shell={shell} className="hd-hm" />

            {variant === "centered" && (
              <nav aria-label={st("روابط إضافية")} className="hd-hn hd-hn--b max-lg:hidden">
                <ul className="hd-navlinks">{items.slice(half)}</ul>
              </nav>
            )}

            {variant === "default" && (
              <nav aria-label={st("القائمة الرئيسية")} className="hd-hn">
                {links}
              </nav>
            )}

            {variant === "compact" && (
              <button type="button" onClick={openSearch} className="hd-hsearch">
                <Search aria-hidden />
                <span>{st("دوّر على فستان، قميص، جاكيت…")}</span>
                <kbd dir="ltr">⌘K</kbd>
              </button>
            )}

            <div className="hd-he">
              {variant === "default" && (
                <button type="button" onClick={openSearch} aria-label={st("البحث")} className="hd-icon max-lg:hidden">
                  <Search />
                </button>
              )}
              {variant !== "centered" && <AppearanceToggle className="max-lg:hidden" />}
              <button type="button" onClick={openWishlist} aria-label={wish > 0 ? st("المفضلة، فيها {0}", num(wish)) : st("المفضلة")} aria-haspopup="dialog" className="hd-icon relative max-sm:hidden">
                <Heart />
                <Count n={wish} />
              </button>
              <button type="button" onClick={openCart} aria-label={bag > 0 ? st("الحقيبة، فيها {0} قطعة", num(bag)) : st("الحقيبة")} aria-haspopup="dialog" className="hd-icon relative -me-2">
                <ShoppingBag />
                <Count n={bag} />
              </button>
            </div>
          </div>
        </div>

        {/* The collections panel (desktop): every collection as a portrait tile, then a promo. */}
        {shelves.length > 0 && variant !== "compact" && (
          <div id={MEGA_ID} className="hd-mega max-lg:hidden" data-open={mega} inert={!mega} onMouseEnter={() => hover(true)}>
            <div className="hd-wrap hd-mega-inner">
              <div className="min-w-0">
                <p className="hd-kicker" style={stagger(0)}>
                  {st("الأقسام")}
                </p>
                <ul className="hd-mega-grid">
                  {shelves.slice(0, 6).map((c, i) => (
                    <li key={c.id} style={stagger(i + 1)}>
                      <Link href={url(`/categories/${c.slug}`)} className="hd-mega-item group">
                        <span className="hd-mega-art">
                          <CategoryArt name={c.name} image={c.image} sizes="12rem" className="hd-zoom" />
                        </span>
                        <span className="mt-2.5 block truncate text-sm text-(--hd-ink)">{c.name}</span>
                        <span className="block text-xs text-(--hd-ink-2)">{st("{0} قطعة", num(c.productCount))}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2" style={stagger(9)}>
                  {quick.map((l) => (
                    <Link key={l.href} href={url(l.href)} className="hd-link text-sm">
                      <span className="hd-underline">{l.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
              {shell.banner && (
                <BannerLink banner={shell.banner} storeSlug={shell.slug} className="hd-mega-promo group" aria-label={shell.banner.title}>
                  <BannerImage banner={shell.banner} sizes="22rem" className="hd-zoom object-cover" />
                  <span aria-hidden className="hd-shade" />
                  <span className="hd-mega-promo-copy">
                    <span className="hd-face block text-lg leading-snug">{shell.banner.title}</span>
                    {shell.banner.link && <span className="mt-2 inline-flex items-center gap-1 text-xs">{shell.banner.cta} ›</span>}
                  </span>
                </BannerLink>
              )}
            </div>
          </div>
        )}
      </header>
      <div aria-hidden className="hd-mega-scrim max-lg:hidden" data-open={mega} onMouseEnter={() => hover(false)} onClick={() => setMega(false)} />

      {/* The menu: a drawer from the start on phones (and every size on compact). */}
      <Dialog.Root open={menu} onOpenChange={setMenu}>
        <Dialog.Portal>
          <Dialog.Overlay className={cn(HD_PORTAL, "hd-scrim fixed inset-0 z-50")} />
          <Dialog.Content dir={shell.dir} aria-describedby={undefined} className={cn(HD_PORTAL, "hd-drawer hd-drawer--start fixed inset-y-0 start-0 z-50 flex w-[min(92vw,24rem)] flex-col bg-(--hd-sheet) outline-none")}>
            <Dialog.Title className="sr-only">{st("القائمة")}</Dialog.Title>
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-(--hd-line) px-6">
              <StoreMark shell={shell} max={36} onClick={() => setMenu(false)} />
              <Dialog.Close className="hd-icon -me-2" aria-label={st("إغلاق القائمة")}>
                <X />
              </Dialog.Close>
            </div>
            <div className="hd-stagger flex-1 overflow-y-auto overscroll-contain px-6 py-6">
              <ul className="hd-menu-big">
                <li style={stagger(0)}>
                  <Link href={url("/products")} onClick={() => setMenu(false)}>
                    <span>{st("كل القطع")}</span>
                    <Arrow />
                  </Link>
                </li>
                {shelves.map((c, i) => (
                  <li key={c.id} style={stagger(i + 1)}>
                    <Link href={url(`/categories/${c.slug}`)} onClick={() => setMenu(false)}>
                      <span className="hd-menu-art">
                        <CategoryArt name={c.name} image={c.image} sizes="40px" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <Arrow />
                    </Link>
                  </li>
                ))}
              </ul>
              <hr className="hd-hr my-7" />
              <ul className="hd-menu-small" style={stagger(shelves.length + 1)}>
                {[...quick, ...house].map((l) => (
                  <li key={l.href}>
                    <Link href={url(l.href)} onClick={() => setMenu(false)}>
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      openWishlist();
                    }}
                  >
                    {st("المفضلة{0}", wish > 0 ? ` (${num(wish)})` : "")}
                  </button>
                </li>
              </ul>
              <div className="mt-8 space-y-5" style={stagger(shelves.length + 2)}>
                <AppearanceSegments />
                {(wa || socials.length > 0) && (
                  <div className="flex items-center gap-1">
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={st("واتساب")} className="hd-icon -ms-2">
                        <MessageCircle />
                      </a>
                    )}
                    {socials.map(({ label, href, Icon }) => (
                      <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="hd-icon">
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
      <WishlistDrawer storeSlug={shell.slug} storeName={shell.name} dir={shell.dir} />
      <QuickView storeSlug={shell.slug} storeName={shell.name} dir={shell.dir} />
      <SearchSheet shell={shell} />
    </>
  );
}
