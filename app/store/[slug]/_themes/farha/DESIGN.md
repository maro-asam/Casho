# Casho Farha (كاشو فَرحة) — design system

A storefront for gift shops — boxes, flowers, chocolate, candles, accessories — built like the gift itself: warm paper pages, a satin ribbon in the merchant's color tying the page together, gifts wrapped with a bow, prices on hanging gift tags and a handwritten card with every order. "Farha" is the Arabic word for joy, the thing a gift is for. The code, copy and art are Casho's own.

## Principles
1. **The ribbon ties the page.** One satin ribbon (`Ribbon` + `Bow` in `ui.tsx`, the color `--fr-ribbon` = the merchant's accent) recurs everywhere: across the hero box, over every category tile, as the offer strip, the announcement bar, the gift finder's lid and the footer's edge. It's drawn in CSS gradients (two stitch lines, a sheen) and one SVG bow, so it follows the brand color in light and dark.
2. **Two voices.** El Messiri (`--fr-face`, Arabic + Latin) carries headings, the mark and prices; Aref Ruqaa (`--fr-hand-face`) is the handwriting — kickers, the hero's "لكل مناسبة هدية" and the gift card itself. The merchant's store font stays for body text.
3. **Color has jobs.** `--primary` (a deep wine by default) fills buttons and the ink band (deals, footer); `--accent` is the ribbon, the sale tag and "وفّر X"; `--secondary` (blush) is the alt band and the photo plate. Everything else is mixed from background / foreground.
4. **Three tones.** `Band tone="page" | "alt" | "ink"`. Alt mixes the secondary into the page; ink is the primary deepened with light text. Ink scopes re-run the derived tokens so tags, cards and buttons inside read right.
5. **Light and dark are one design.** The preset is `adaptive`: brand colors apply to both appearances, surface colors only to the one they were picked in. In dark the ribbon brightens and the gift card stays paper.
6. **Nothing fake.** Occasions are computed from the real calendar (Hijri ones marked approximate); tags come from real discounts, `isNew` and stock; "وفّر" is the real amount; the hero's open box shows the store's own products. Casho has no accounts or inbox, so favorites live in the browser and every hand-off (hint, wishlist, ask, occasion help) goes to WhatsApp.

## Signature pieces
- **The wrapped box** (`sections/HeroSlides.tsx` → `GiftBoxHero`): the banner inside a rounded box on a dotted wrapping-paper backdrop, the ribbon crossing near its corner, the bow tied on the knot (a short "tie" animation) and a tag hanging from it signed "مع حب" + the store's name (hidden on phones). The words sit beside it; slides change the words and the photo together.
- **The price tag** (`ui.tsx` → `PriceTag`): the card's price on a paper tag hung by a string from the photo's corner; on a real discount it turns ribbon-colored with the old price struck above. It swings once on hover.
- **Gift boxes** (`sections/GiftBoxes.tsx`, `showCategories`): each category is a wrapped tile — the photo with the ribbon crossed over it and a bow — with the name and "{n} هدية" under it; circles get a ribbon ring with the bow on top.
- **المناسبات الجاية** (`sections/Occasions.tsx`, section `showOccasions`, offered only with this theme): the next four occasions as tear-off calendar pages — month, day, weekday, name and "فاضل X يوم" — the nearest one in ribbon color. Dates come from `upcomingOccasions` in `lib/farha.ts` (Gregorian dates roll over; Ramadan and the Eids are found with the Umm al-Qura calendar and marked "تقريبًا"); today is the server's Cairo day, then the browser's (`lib/today.ts`, no hydration mismatch). Each links to a category named after it (`occasionCategory`), else to WhatsApp, else to all gifts.
- **مش عارف تجيب إيه؟** (`sections/GiftFinder.tsx`, `showGiftFinder`): a gift box with the ribbon on its lid; pick a budget (tiers from the store's own prices, `budgetTiers`) and a kind (category) and matching gifts appear as tagged minis, with a WhatsApp "اختار معايا" fallback.
- **The gift card** (`product/GiftNote.tsx`, Studio `layout.giftNote`): a switch on the product page opens إلى / الرسالة (240 characters) / من beside a live preview in the hand face under a bow. It rides on the cart line's `selectedFeatures` (`giftTo` / `giftMessage` / `giftFrom`, `lib/orders/account-fields.ts`), so the merchant sees it on the order page, invoice, emails and tracking; the cart, drawer and checkout show it as a small card (`GiftCardLine`).
- **The open box** (`sections/Hero.tsx` → `Unwrap`): with no banners (or Studio → minimal) the store's name beside a box with its lid lifted, three of the store's products rising out and a few confetti drifting.
- **Hints and wishlists**: "لمّح لحد إنك نفسك فيها" sends the gift's link on WhatsApp to whoever should buy it; the favorites drawer sends the whole list.
- **Product page** (`pdp/FarhaProduct.tsx`): the gallery, the brand or category in the hand face, the price with "وفّر", options, the gift card, add / buy now, then delivery notes, "عندك سؤال عن الهدية؟" on WhatsApp, and folds — description, "اللي جوه الهدية" (from «خصائص مخصصة» keys like المحتويات / يشمل), details, shipping & returns.

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `default` (theme default) / `centered` / `compact` | the mark on the start with the links beside it / the mark in the middle with the links split around it and a slim service row / the mark, a wide search field and the icons, every link in the menu |
| Hero `split` (default) / `fullscreen` / `compact` / `minimal` | the wrapped box beside the words / the banner edge to edge, a ribbon hanging from a bow down its start side and the words on a gift card / the store's name over a shelf of wrapped banners / the open box with the store's gifts (also used without banners) |
| Product card `default` (theme default) / `minimal` / `elegant` / `bold` | the price on the hanging tag / bare, the price under the name / centered copy in the display face / a wine card with the tag (`[data-card]` on the store root) |
| Category shape `square` (default) / `circle` / `pill` | wrapped tiles with the ribbon crossed / round portraits in a ribbon ring with a bow / one row of ribbon-ended name pills |
| Buttons `pill` (default) / `rounded` / `sharp` | `--store-btn-radius` |
| Image ratio (default square), grid columns | `--store-img-ratio`, `--store-grid-cols` |
| Density | `[data-density]` → section rhythm and gaps |
| Motion `none` / `subtle` (default) / `dynamic` | still / fades as things scroll in, the bow ties itself, the gifts pop out of the open box, tags swing and the offer ribbon scrolls / adds travel and a deeper settle on the hero |
| Colors, radius, font | primary → buttons and the ink band, accent → the ribbon, bows, sale tags, secondary → the alt band and plates, surfaces → the appearance they were picked in; radius scales every corner (`--fr-r`); the store font sets body text |
| كارت إهداء مع الهدية (`layout.giftNote`, this theme only) | on (default): the gift card on the product page / off: no card field |
