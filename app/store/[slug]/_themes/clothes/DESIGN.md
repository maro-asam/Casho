# Casho Clothes (كاشو كلوز) — design system

A storefront for clothing stores — and any store that sells by size and color — built as a busy modern shop with every selling tool in reach: a black marquee over a clear header, a full-screen slideshow with a big counter, story-style category circles, rounded photo cards that show the second photo, the real discount, «فاضل N بس» and the sizes to add from the card, category tabs, «اشتري اللوك», a size guide, a sticky buy bar and a delivery date. Heavy Alexandria headings (Archivo for Latin), white pages, a black ink and one hot accent; light and dark. The feature set is inspired by the big multi-purpose fashion presets on other platforms; the code, copy and art are Casho's own. Clothes started from Hendam's components for the behaviour (cart, quick view, wishlist, search, size guide, reviews, policies) and redraws the surfaces.

## Principles
1. **Sell from the card.** A piece whose one choice is the size gets its sizes on the card (`product/SizeQuick.tsx`): they rise over the photo for a mouse and sit under it on touch; one tap adds that size (and the piece's single color, if it has one) with the store's own cart action. Pieces with colors to pick open the quick view instead.
2. **Nothing fake.** The discount pill is the real percent, «جديد» is `isNew`, «فاضل N بس» and the page's stock meter read the real stock (≤ 5), the delivery dates come from the store's shipping methods and are counted in the shopper's browser, and «اشتري اللوك» never draws on the photo — it lists pieces to wear with it.
3. **Heavy type, quiet surfaces.** Alexandria 700–800 sets headings, the slideshow, the counter and the tabs (`--cl-face`); the store font sets body text and prices. Surfaces are mixed from background / foreground; `--primary` fills buttons and the ink band (marquee, deals, footer); `--accent` is the hot color — the sale pill, the story rings, the slideshow's button, the badge in the menu, the stock dot.
4. **Rounded and soft.** Cards, tiles and the look photo take `--cl-r` (the preset's `1rem`; the Studio's radius scales it); buttons are pills by default.
5. **Light and dark are one design.** The preset is `adaptive`: brand colors reach both appearances, surfaces only the one they were picked in.

## Signature pieces
- **Marquee** (`header/Announcement.tsx`): the announcement's messages (split by `|` or new lines) run by in a loop with a star between them; stops on hover; still (first message, centered) for reduced motion or the Studio's "no motion".
- **Header** (`header/ClothesHeader.tsx`): mark on the start, links in the middle with a «جديد» badge and the collections panel (tiles + the newest banner as a promo), icons on the end; clear over the slideshow, solid once scrolled, out of the way while scrolling down and back on the way up.
- **Slideshow** (`sections/HeroSlides.tsx`): banners full screen, the big title low on the start, the slide number large on the end with the next slide's title (tap to go), progress bars that fill with time; autoplay stops on hover, focus, pause or reduced motion.
- **Story circles** (`sections/Looks.tsx`, Studio `circle`, the default): round photos ringed in the accent.
- **Promo tiles** (`Collections`): rounded tiles with the name and a pill low on the start; tiles without a photo take an accent or primary tint.
- **الأقسام في تابات** (`sections/CategoryTabs.tsx`, section `showCategoryTabs`, this theme only): the biggest sections among the page's products as pill tabs over one grid (`categoryTabs` in `lib/clothes.ts`, tested).
- **اشتري اللوك** (`sections/ShopTheLook.tsx`, section `showShopTheLook`, this theme only): the second banner (or the first) large, and beside it up to four in-stock pieces from different sections (`lookPieces`, tested), numbered, each added from its row, with the whole look's price.
- **Size guide and اعرف مقاسك** (`pdp/SizeGuide.tsx`, `sections/SizeFinder.tsx`): as in Hendam (`showSizeFinder` is offered with both themes).
- **Product page** (`pdp/ClothesProduct.tsx`): gallery with a loupe, the title, price, stock line and meter, «اطلب النهارده ويوصلك بين …» (`pdp/Arrival.tsx`), options, the buy buttons, service facts, ask on WhatsApp, then tabs — description, fabric & care, details, shipping & exchange (`pdp/InfoTabs.tsx`); a sticky buy bar once the buttons scroll away (all sizes); related pieces and recently viewed.
- **Back to top** (`footer/BackToTop.tsx`): after two screens; lifts over the buy bar.

## Theme switches (Studio → المميزات)

| Switch | On (default) | Off |
|---|---|---|
| `layout.stickyBuy` | the buy bar stays at the bottom of the product page | `data-sticky-buy="off"` on the store root (CSS) |
| `layout.stockCount` | «فاضل N بس» on cards and the stock meter on the page at 5 or fewer | `data-stock-count="off"` (CSS) |

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `default` (theme default) / `centered` / `compact` | mark on the start, links in the middle / the mark centered with the links split around it and a service row / mark, a wide search field and the icons |
| Hero `fullscreen` (default) / `split` / `compact` / `minimal` | the slideshow with the counter / two campaign halves / the store's name over three captioned frames / the rack: the name with three pieces (also used without banners) |
| Product card `default` (default) / `minimal` / `elegant` / `bold` | the rounded photo card / small corners, no shadows / centered copy / ink card (`[data-card]`) |
| Category shape `circle` (default) / `square` / `pill` | story circles / tall rounded tiles / one row of name pills |
| Buttons `pill` (default) / `rounded` / `sharp` | `--store-btn-radius` |
| Image ratio (default portrait), grid columns | `--store-img-ratio`, `--store-grid-cols` |
| Density | `[data-density]` → section rhythm and gaps |
| Motion `none` / `subtle` (default) / `dynamic` | still (the marquee stands, slides don't turn) / fades as sections scroll in / adds travel |
| Colors, radius, font | primary → buttons and ink bands, accent → the hot color; radius scales every corner (`--cl-r`); the store font sets body text and prices |

Every other home section is a standard one, so a merchant moving from another theme keeps their content and order (`constants/store-themes.clothes.test.ts`). A demo store: `node scripts/seed-clothes-demo.mjs`.
