# Casho Hendam (كاشو هِندام) — design system

A storefront for clothing brands, built like a fashion house's site: white pages and stone bands, big lifestyle photography edge to edge, a quiet slate ink, small tracked labels and pill buttons — the color comes from the clothes. "Hendam" is the Arabic word for how someone is dressed and turned out. The layout language (a clear header over a campaign, tall look tiles, split campaigns, square corner tags) is inspired by the big fashion presets on other platforms; the code, copy and art are Casho's own.

## Principles
1. **Photos lead.** Campaigns, collections and the split halves run edge to edge; product photos sit on a flat stone plate (`--hd-plate`) at the Studio's ratio (portrait by default). Nothing frames or decorates a photo.
2. **One quiet voice.** Jost (Latin) + IBM Plex Sans Arabic (Arabic) at medium weight carry headings, the mark and numbers through one stack (`--hd-face`); the merchant's store font stays for body text. Jost's metric fallback is off (`fonts.ts`) so Arabic never falls to a local Arial face. Small labels are tracked; Latin ones go uppercase.
3. **Color is in the clothes.** `--primary` fills buttons and the ink band (deals, footer), `--accent` is only the sale ink (the "خصم" tag tint and "وفّر X"). Everything else is mixed from background / foreground, so the merchant's brand colors carry the store without fighting the photos.
4. **Three tones.** `Band tone="page" | "alt" | "ink"`. Stone mixes the merchant's secondary into the page; ink is the primary deepened to a slate with light text. Ink scopes re-run the derived tokens, so cards and buttons inside read right.
5. **Light and dark are one design.** The preset is `adaptive`: brand colors apply to both appearances, surface colors to light only. Shoppers switch from the header's service row (desktop), the menu and the footer.
6. **Nothing fake.** Tags come from real discounts, `isNew` and stock; "وفّر" is the real amount; the hero's pieces are the store's in-stock featured products; the size finder says it's approximate and points to the chart. Casho has no accounts or inbox, so the favorites live in the browser and hand-offs go to WhatsApp.

## Signature pieces
- **The campaign** (`sections/HeroSlides.tsx`): banners fill the screen one at a time under a clear header (CSS `:has`, no flash), the caption low on the start, and two of the season's pieces as small white shoppable cards on the end (desktop). Thin lines count the slides and fill with time; autoplay stops on hover, focus, pause or reduced motion.
- **The fashion header** (`header/HendamHeader.tsx`): a stone announcement bar, a slim service row (track, returns, customer care, socials, light/dark), the mark centered with the links split around it, and a sections panel of portrait tiles with a promo.
- **Looks** (`sections/Looks.tsx`): collections as tall portrait tiles with the name under each, sliding sideways.
- **Campaign halves** (`sections/Editorial.tsx` → `Collections`): two collections edge to edge with the title centered over each and a light pill; three or four make a mosaic.
- **The card** (`product/ProductCard.tsx`): the second photo fades in on hover, a square tag in the end corner (sale tint / ink "جديد" / sold out), quick view rising as a white pill (a round + on touch), the favorite heart on the start, and under it the name, the struck price, the price and "وفّر X", then the colors as dots.
- **Size guide** (`pdp/SizeGuide.tsx`): only where it fits — letter sizes get a women / men chart with just the rows the piece comes in, the finder and how to measure; EU numbers on shoes (by the product's or category's name) get foot lengths. Pure logic in `lib/hendam.ts`, tested.
- **اعرف مقاسك** (`sections/SizeFinder.tsx`, section `showSizeFinder`, offered only with this theme): height + weight → an approximate size (`estimateSize`: the weight nudged by height against common ready-to-wear bounds, with the next size up near the top of a size), linked to `/products?size=…` with the store's own spelling of that size. It turns itself on once products have letter sizes.
- **Product page** (`pdp/HendamProduct.tsx`): thumbnails in a column beside the large photo (loupe on hover), the title, price, the first paragraph of the description and a stock dot, then options, a full-width pill, and folds — description, fabric & care (from «خصائص مخصصة» keys like الخامة / العناية), details, shipping & returns with the returns policy link.

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `centered` (theme default) / `default` / `compact` | the fashion header: service row, links split around the centered mark / mark on the start with the links beside it / mark, a wide search field and the icons, every link in the menu |
| Hero `fullscreen` (default) / `split` / `compact` / `minimal` | the campaign with the season's pieces / two campaign halves side by side / the lookbook strip: the store's name over three captioned frames / the rack: the name on a stone panel with three pieces (also used without banners) |
| Product card `minimal` (default) / `default` / `elegant` / `bold` | bare under the photo / framed box / centered copy in the display face / ink card (`[data-card]` on the store root) |
| Category shape `square` (default) / `circle` / `pill` | tall look tiles / round portraits / one row of outlined pills with counts |
| Buttons `pill` (default) / `rounded` / `sharp` | `--store-btn-radius` |
| Image ratio (default portrait), grid columns | `--store-img-ratio`, `--store-grid-cols` |
| Density | `[data-density]` → section rhythm and gaps |
| Motion `none` / `subtle` (default) / `dynamic` | still / fades as things scroll in and a slow settle on the campaign / adds travel |
| Colors, radius, font | primary → buttons and the ink band, accent → the sale ink, secondary → the stone band, surfaces → light mode; radius scales every corner (`--hd-r`); the store font sets body text |
