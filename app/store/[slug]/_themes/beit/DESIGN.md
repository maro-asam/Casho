# Casho Beit (كاشو بيت) — design system

A storefront for furniture stores, workshops and showrooms. Furniture is bought by the room and by the measurement, so Beit shows a **whole room** first, sends shoppers **room by room**, and puts the **measurements, material and warranty** of every piece next to its price. Linen, espresso ink and one walnut accent; Noto Naskh headings over the merchant's own store font. "Beit" (بيت) is home. The code, copy and art are Casho's own; Beit started as a copy of Nesma's components and keeps their behaviour (cart, quick view, wishlist, search, reviews, policies).

## Principles
1. **The room sells the piece.** The default hero (`sections/Showroom.tsx`) shows each banner as a whole room on the full screen under a clear header (`[data-under]`), its title and line low on the start like a gallery caption. Room photos are cropped to fill (`object-cover`) because they're photographs, not designed art; a merchant with designed banners picks Studio hero `split`, which keeps them whole.
2. **Real pieces, real prices.** Up to three in-stock products (featured first) hang on the room as price tags with a pin — on the end on desktop, as a sliding row under the room on phones. They're labelled «من المعرض», not "in this photo": Casho doesn't know what's in the merchant's picture.
3. **Shop by room.** Categories (Studio `square`, the default) are rooms: the first a tall tile, four around it, more in an even grid under them (`Rooms` in `sections/Categories.tsx`). Each tile has the photo filling it, the name in Naskh, "N قطعة · من X" from `productCount` / `fromPrice`, and a floor-plan number. A category without a photo gets a walnut plate.
4. **Measurements first.** The product page reads the merchant's «خصائص مخصصة» with `lib/specs.ts` (pure, tested): width / depth / height from separate rows (العرض، الطول، العمق، الارتفاع, W/D/H) or one combined row (الأبعاد / المقاس: `220×92×84 سم`, Arabic digits too), plus الخامة and الضمان. A bare number gets "سم". The spec card draws a block with the real numbers on its edges; the rows it used leave the details list so nothing repeats. No measurements (and not both material and warranty) → no card.
5. **One mark, used lightly.** The rule (`Rule` in `ui.tsx`, `--bt-rule` = accent): a short walnut line with a square joint, under section titles. The offer strip is separated by small walnut diamonds; the footer has a straight seam. Nothing else is decorative.
6. **Color has jobs.** `--primary` (espresso) fills buttons, "جديد" tags and the ink band (deals, footer), deepened as `--bt-inkband`. `--accent` (walnut) is the rule, kickers, pins and the spec drawing. Sale is always coral. Surfaces are mixed from background / foreground, so the merchant's colors carry the page.
7. **Light and dark are one design.** The preset is `adaptive`: brand colors reach both appearances, surfaces only the one they were picked in. In dark the page turns to dark walnut and the primary to sand.

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `default` (theme default) / `centered` / `compact` | the mark on the start with links and a mega menu / the mark in the middle / the mark, a wide search field and the icons |
| Hero `fullscreen` (default) / `split` / `compact` / `minimal` | the showroom: rooms full screen with price tags and a numbered counter / the banner's words beside its picture, kept whole / the store's name over a row of banner cards / the welcome: name, line and a window of products (also used with no banners) |
| Product card `default` / `minimal` / `elegant` / `bold` | add button across the foot / round add button over the photo / centered copy / ink card (`[data-card]`) |
| Category shape `square` (default) / `circle` / `pill` | shop by room (bento of tall photo tiles) / round thumbnails / a row of name pills |
| Buttons `sharp` (default) / `rounded` / `pill` | `--store-btn-radius` (also the tags, tiles and spec card) |
| Image ratio (default landscape), grid columns | `--store-img-ratio` (product photos), `--store-grid-cols` |
| Density (default spacious) | `[data-density]` → section rhythm and gaps |
| Motion `none` / `subtle` (default) / `dynamic` | still: the rooms don't advance, no zoom or pin pulse (`motionOff()`) / a slow zoom on each room, fades as sections scroll in / adds travel to the reveals |
| Colors, radius, font | primary → buttons and the ink band, accent → rule, pins, drawing; the store font sets body text, prices and numbers (`--bt-num`), Noto Naskh Arabic (`--font-beit-display`) sets headings |

Beit has no theme-only sections or switches. Every home section is a standard one, so a merchant moving from another theme keeps their content and order (`constants/store-themes.beit.test.ts`). A demo store: `node scripts/seed-beit-demo.mjs` (measurements in each product's details).
