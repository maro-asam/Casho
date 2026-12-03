# Casho Nesma (كاشو نَسمة) — design system

A storefront for any field. It's built for the merchant who designs their own banners and category art in Canva or Photoshop, with the words already inside the picture. Nesma shows that art **whole, never cropped**, sized to the art's own shape, so the store looks the way its owner made it. Around the art the page stays calm: a sand page, a navy ink and one golden wave as the signature. "Nesma" (نَسمة) is a light sea breeze. The code, copy and art are Casho's own.

It came from a real case. A merchant with designed, text-heavy banners and wide category art couldn't make their store look right in a theme that cropped pictures into fixed frames, and they couldn't find the settings for their field. So the rules below are about showing what the merchant uploaded and making every Studio switch do something you can see.

## Principles
1. **The merchant's picture is the design.** Banners, category art, collection art and the custom banner render as plain `<img>` with their real width and height (`height: auto`). They are never `object-cover` and never get a forced ratio. A phone version (`mobileImage`) swaps in under 768px. Text is laid over a picture only when the merchant typed words in the Studio (the custom banner's "image & text" mode). Designed art keeps its own words.
2. **The art picks the columns.** `ArtShape` (`sections/ArtShape.tsx`) reads the median shape of the loaded pictures and sets `data-art="wide" | "square" | "tall"`. Wide art gets fewer, larger columns: 2 on desktop, 3 when there are more than four (`data-many`), and one row that slides on a phone's home page (`data-row`). Square and tall art get the usual grid. A category with no picture gets a plate with its name and the wave, never a giant letter.
3. **Every card can be bought from.** The default card has an "أضف للسلة" button across its foot, or "اختار" when the product has options, so the shopper doesn't have to guess. Minimal turns it into a round button over the photo. Prices are semibold, and a sale price is coral (`--ns-sale`) next to the struck price.
4. **One signature, used lightly.** The wave (`Wave` / `WaveEdge` in `ui.tsx`, in `--ns-wave` = the merchant's accent) sits under section titles, between offer-strip items, on name plates and at the footer's top edge. Nothing else is decorative.
5. **Color has jobs.** `--primary` (deep navy by default) fills buttons, "جديد" tags and the ink band (announcement, deals, footer), deepened as `--ns-inkband`. `--accent` (gold) is the wave and kickers. `--secondary` (mist) is the alt band and the plates. Sale is always coral, readable on any brand. Everything else is mixed from background and foreground, so a merchant's own colors carry the whole page.
6. **Three tones.** `Band tone="page" | "alt" | "ink"`. Ink scopes (and bold cards) swap the pair and re-run the derived tokens, so prices, tags and buttons inside read right.
7. **Light and dark are one design.** The preset is `adaptive`: brand colors apply to both appearances, surface colors only to the one they were picked in. In dark the page turns deep sea and the primary turns sand, so buttons stay light on dark.
8. **Neutral copy, any field.** No word assumes what the store sells ("كل المنتجات", "مختارات لك", "الأكثر طلبًا", "شارك المنتج"). Casho has no accounts or inbox, so favorites live in the browser, and share / ask / wishlist go to WhatsApp (`lib/nesma.ts`).

## Signature pieces
- **Poster hero** (`fullscreen`, the default): the merchant's banners whole in a soft frame, sliding every 6s with a progress dot, arrows on desktop and swipe on touch (`useSlides` in `HeroSlides.tsx`). Banners with no picture fall back to the welcome (store name, description, buttons and a window of the store's in-stock products).
- **Categories**: each category's picture whole with the name and count under it, or a name plate. The mega menu reuses the same pictures and promotes the first banner.
- **Collections**: the merchant's chosen collections (or their categories), with each picture whole over a short foot.
- **Custom banner**: no words → the picture whole as a link. With words → copy beside the art (`data-art-first` / `data-center` follow the Studio), with the wave under the headline.
- **Deals band**: in-stock products with a real discount, best first, on the ink band with the optional countdown. It's a grid on desktop and a rail on phones.
- **Join band**: "الجديد يوصلك الأول" with a WhatsApp hand-off, since Casho doesn't collect emails here.

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `default` (theme default) / `centered` / `compact` | the mark on the start with the links beside it and a mega menu / the mark in the middle with the links split around it / the mark, a wide search field and the icons, every link in the menu |
| Hero `fullscreen` (default) / `split` / `compact` / `minimal` | the poster: banners whole, sliding / one banner beside its headline, text and buttons / the store's name over a row of banner cards, each with its title and link / the welcome: name, description and a window of the store's products (also used when there are no banners) |
| Product card `default` (theme default) / `minimal` / `elegant` / `bold` | the add button across the foot / bare, a round add button over the photo / centered copy under an arched photo, a solid add button / an ink card with light text and a solid add button (`[data-card]` on the store root) |
| Category shape `square` (default) / `circle` / `pill` | each picture whole at its own shape (wide art → fewer columns, a sliding row on phones) / round thumbnails with the name under them / one row of name pills with the count |
| Buttons `pill` (default) / `rounded` / `sharp` | `--store-btn-radius` |
| Image ratio (default square), grid columns | `--store-img-ratio` (product photos only; the merchant's art stays whole), `--store-grid-cols` |
| Density | `[data-density]` → section rhythm and gaps (compact 2.25–3.5rem, default 3–4.75rem, spacious 4–7rem) |
| Motion `none` / `subtle` (default) / `dynamic` | still, the offer strip stops and the hero doesn't advance (`motionOff()`) / fades as things scroll in, rows stagger, the offer strip scrolls / adds travel to the reveals |
| Colors, radius, font | primary → buttons, "جديد" tags and the ink band, accent → the wave and kickers, secondary → the alt band and plates, surfaces → the appearance they were picked in; radius scales every corner; the store font sets body text, Rubik (`--font-nesma-display`) sets headings, prices and numbers |

Nesma has no theme-only sections or switches. Every home section is a standard one, so a merchant moving from another theme keeps their content and order (`constants/store-themes.nesma.test.ts`).
