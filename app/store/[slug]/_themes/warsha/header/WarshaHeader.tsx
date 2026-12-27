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
import { Arrow, CategoryArt, WS_PORTAL, num, stagger } from "../ui";
import Announcement from "./Announcement";
import { AppearanceSegments, AppearanceToggle } from "./AppearanceToggle";
import SearchSheet from "./SearchSheet";
import StoreMark from "./StoreMark";
import FinderDialog from "../fit/FinderDialog";
import RideChip from "../fit/RideChip";
import { st } from "@/lib/i18n/storefront";

const MEGA_ID = "ws-mega";
/** Collections that get their own link in the bar; the rest live in the panel. */
const BAR_LINKS = 4;

/** Studio "navbar" setting:
 *  default  — the mark on the start, the links in the middle of the bar with
 *             the collections panel, the icons on the end
 *  centered — the mark in the middle with the links split around it, a slim
 *             service row above
 *  compact  — the mark, a wide search field and the icons over a rail of
 *             sections (theme default) */
type Variant = "default" | "centered" | "compact";
const variantOf = (v: StoreShell["navbarVariant"]): Variant => (v === "centered" ? "centered" : v === "compact" ? "compact" : "default");

function Count({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span key={n} aria-hidden className="ws-count ws-bump">
      {num(Math.min(n, 99))}
    </span>
  );
}

export default function WarshaHeader({ shell }: { shell: StoreShell }) {
  const variant = variantOf(shell.navbarVariant);
  const path = useStorePath(shell.slug);
  const bag = useCartCount(shell.slug);
  const wish = useLocalList(wishKey(shell.slug), 60).list.length;
  const [mega, setMega] = useState(false);
  const [menu, setMenu] = useState(false);
  const [stuck, setStuck] = useState(false);
  // Out of the way while the shopper scrolls down the page, back on the way up.
  const [away, setAway] = useState(false);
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
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setStuck(y > 8);
      if (Math.abs(y - last) > 6) {
        setAway(y > last && y > 320);
        last = y;
      }
    };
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
    <button type="button" aria-expanded={mega} aria-controls={MEGA_ID} onClick={() => setMega((v) => !v)} onMouseEnter={() => hover(true)} className="ws-navlink" data-menu>
      {st("الأقسام")}
    </button>
  );
  const items = [
    <li key="new" onMouseEnter={() => hover(false)}>
      <Link href={url("/products?sort=newest")} className="ws-navlink">
        {st("وصل حديثًا")}
        <span className="ws-navbadge">{st("جديد")}</span>
      </Link>
    </li>,
    ...(megaTrigger ? [<li key="mega">{megaTrigger}</li>] : []),
    ...barLinks.map((c) => (
      <li key={c.id} onMouseEnter={() => hover(false)}>
        <Link href={url(`/categories/${c.slug}`)} aria-current={isActivePath(path, `/categories/${c.slug}`) ? "page" : undefined} className="ws-navlink">
          {c.name}
        </Link>
      </li>
    )),
    <li key="all" onMouseEnter={() => hover(false)}>
      <Link href={url("/products")} aria-current={path === "/products" ? "page" : undefined} className="ws-navlink">
        {st("كل المنتجات")}
      </Link>
    </li>,
  ];
  const half = Math.ceil(items.length / 2);
  const links = <ul className="ws-navlinks">{items}</ul>;

  return (
    <>
      <Announcement text={shell.announcementText} />
      <header
        className="ws-header"
        data-tone="ink"
        data-variant={variant}
        data-stuck={stuck}
        data-away={away && !mega && !menu}
        data-open={mega}
        onMouseLeave={() => hover(false)}
        onBlur={(e) => {
          if (mega && !e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(false);
        }}
      >
        {variant === "centered" && (
          <div className="ws-service max-lg:hidden">
            <div className="ws-wrap ws-service-inner">
              <ul className="flex items-center gap-6">
                {service.map((l) => (
                  <li key={l.href}>
                    <Link href={url(l.href)} className="ws-service-link">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="flex items-center gap-1">
                {socials.map(({ label, href, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="ws-icon ws-icon--sm">
                    <Icon aria-hidden />
                  </a>
                ))}
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={st("واتساب")} className="ws-icon ws-icon--sm">
                    <MessageCircle />
                  </a>
                )}
                <AppearanceToggle className="ws-icon--sm" />
              </div>
            </div>
          </div>
        )}
        <div className="ws-header-bar">
          <div className="ws-wrap ws-header-inner">
            <div className="ws-hs">
              <button type="button" onClick={() => setMenu(true)} aria-label={st("القائمة")} aria-haspopup="dialog" className={cn("ws-icon -ms-2", variant !== "compact" && "lg:hidden")}>
                <Menu />
              </button>
              {variant !== "compact" && (
                <button type="button" onClick={openSearch} aria-label={st("البحث")} className={cn("ws-icon", variant === "default" && "lg:hidden")}>
                  <Search />
                </button>
              )}
            </div>

            {variant === "centered" && (
              <nav aria-label={st("القائمة الرئيسية")} className="ws-hn ws-hn--a max-lg:hidden">
                <ul className="ws-navlinks">{items.slice(0, half)}</ul>
              </nav>
            )}

            <StoreMark shell={shell} className="ws-hm" />

            {variant === "centered" && (
              <nav aria-label={st("روابط إضافية")} className="ws-hn ws-hn--b max-lg:hidden">
                <ul className="ws-navlinks">{items.slice(half)}</ul>
              </nav>
            )}

            {variant === "default" && (
              <nav aria-label={st("القائمة الرئيسية")} className="ws-hn max-lg:hidden">
                {links}
              </nav>
            )}

            {variant === "compact" && (
              <button type="button" onClick={openSearch} className="ws-hsearch">
                <Search aria-hidden />
                <span>{st("دوّر بالاسم أو الماركة أو رقم القطعة…")}</span>
                <span className="ws-hsearch-go">{st("بحث")}</span>
              </button>
            )}

            <div className="ws-he">
              {variant === "default" && (
                <button type="button" onClick={openSearch} aria-label={st("البحث")} className="ws-icon max-lg:hidden">
                  <Search />
                </button>
              )}
              <RideChip storeSlug={shell.slug} className="max-lg:hidden" />
              {variant !== "centered" && <AppearanceToggle className="max-lg:hidden" />}
              <button type="button" onClick={openWishlist} aria-label={wish > 0 ? st("المفضلة، فيها {0}", num(wish)) : st("المفضلة")} aria-haspopup="dialog" className="ws-icon relative max-sm:hidden">
                <Heart />
                <Count n={wish} />
              </button>
              <button type="button" onClick={openCart} aria-label={bag > 0 ? st("السلة، فيها {0} قطعة", num(bag)) : st("السلة")} aria-haspopup="dialog" className="ws-icon relative -me-2">
                <ShoppingBag />
                <Count n={bag} />
              </button>
            </div>
          </div>
        </div>

        {/* The rail of sections under the search field (and the search itself on phones). */}
        {variant === "compact" && (
          <>
            <div className="ws-hphone lg:hidden">
              <div className="ws-wrap">
                <button type="button" onClick={openSearch} className="ws-hsearch ws-hsearch--phone">
                  <Search aria-hidden />
                  <span>{st("دوّر بالاسم أو رقم القطعة…")}</span>
                </button>
                <RideChip storeSlug={shell.slug} compact />
              </div>
            </div>
            <nav aria-label={st("القائمة الرئيسية")} className="ws-hrail max-lg:hidden">
              <div className="ws-wrap">
                {links}
                <ul className="ws-navlinks ws-navlinks--end">
                  {service.map((l) => (
                    <li key={l.href}>
                      <Link href={url(l.href)} className="ws-service-link">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          </>
        )}

        {/* The collections panel (desktop): every collection as a portrait tile, then a promo. */}
        {shelves.length > 0 && (
          <div id={MEGA_ID} className="ws-mega max-lg:hidden" data-open={mega} inert={!mega} onMouseEnter={() => hover(true)}>
            <div className="ws-wrap ws-mega-inner">
              <div className="min-w-0">
                <p className="ws-kicker" style={stagger(0)}>
                  {st("الأقسام")}
                </p>
                <ul className="ws-mega-grid">
                  {shelves.slice(0, 6).map((c, i) => (
                    <li key={c.id} style={stagger(i + 1)}>
                      <Link href={url(`/categories/${c.slug}`)} className="ws-mega-item group">
                        <span className="ws-mega-art">
                          <CategoryArt name={c.name} image={c.image} sizes="12rem" className="ws-zoom" />
                        </span>
                        <span className="mt-2.5 block truncate text-sm text-(--ws-ink)">{c.name}</span>
                        <span className="block text-xs text-(--ws-ink-2)">{st("{0} قطعة", num(c.productCount))}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2" style={stagger(9)}>
                  {quick.map((l) => (
                    <Link key={l.href} href={url(l.href)} className="ws-link text-sm">
                      <span className="ws-underline">{l.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
              {shell.banner && (
                <BannerLink banner={shell.banner} storeSlug={shell.slug} className="ws-mega-promo group" aria-label={shell.banner.title}>
                  <BannerImage banner={shell.banner} sizes="22rem" className="ws-zoom object-cover" />
                  <span aria-hidden className="ws-shade" />
                  <span className="ws-mega-promo-copy">
                    <span className="ws-face block text-lg leading-snug">{shell.banner.title}</span>
                    {shell.banner.link && <span className="mt-2 inline-flex items-center gap-1 text-xs">{shell.banner.cta} ›</span>}
                  </span>
                </BannerLink>
              )}
            </div>
          </div>
        )}
      </header>
      <div aria-hidden className="ws-mega-scrim max-lg:hidden" data-open={mega} onMouseEnter={() => hover(false)} onClick={() => setMega(false)} />

      {/* The menu: a drawer from the start on phones (and every size on compact). */}
      <Dialog.Root open={menu} onOpenChange={setMenu}>
        <Dialog.Portal>
          <Dialog.Overlay className={cn(WS_PORTAL, "ws-scrim fixed inset-0 z-50")} />
          <Dialog.Content dir={shell.dir} aria-describedby={undefined} className={cn(WS_PORTAL, "ws-drawer ws-drawer--start fixed inset-y-0 start-0 z-50 flex w-[min(92vw,24rem)] flex-col bg-(--ws-sheet) outline-none")}>
            <Dialog.Title className="sr-only">{st("القائمة")}</Dialog.Title>
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-(--ws-line) px-6">
              <StoreMark shell={shell} max={36} onClick={() => setMenu(false)} />
              <Dialog.Close className="ws-icon -me-2" aria-label={st("إغلاق القائمة")}>
                <X />
              </Dialog.Close>
            </div>
            <div className="ws-stagger flex-1 overflow-y-auto overscroll-contain px-6 py-6">
              <ul className="ws-menu-big">
                <li style={stagger(0)}>
                  <Link href={url("/products")} onClick={() => setMenu(false)}>
                    <span>{st("كل المنتجات")}</span>
                    <Arrow />
                  </Link>
                </li>
                {shelves.map((c, i) => (
                  <li key={c.id} style={stagger(i + 1)}>
                    <Link href={url(`/categories/${c.slug}`)} onClick={() => setMenu(false)}>
                      <span className="ws-menu-art">
                        <CategoryArt name={c.name} image={c.image} sizes="40px" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <Arrow />
                    </Link>
                  </li>
                ))}
              </ul>
              <hr className="ws-hr my-7" />
              <ul className="ws-menu-small" style={stagger(shelves.length + 1)}>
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
                      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={st("واتساب")} className="ws-icon -ms-2">
                        <MessageCircle />
                      </a>
                    )}
                    {socials.map(({ label, href, Icon }) => (
                      <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="ws-icon">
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
      <FinderDialog storeSlug={shell.slug} dir={shell.dir} />
    </>
  );
}
