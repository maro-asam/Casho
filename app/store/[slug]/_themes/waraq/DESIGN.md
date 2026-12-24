# Casho Waraq (كاشو ورق) — design system

A storefront for stationery shops, bookshops and school suppliers, and one that fits any store. The page is the desk: an open spiral notebook, sticky notes, index cards and a highlighter. Cream paper, a blue-black pen ink (primary) and a red pen (accent); Reem Kufi headings, margin notes in a rounded hand (Marhey), everything else in the merchant's store font. "Waraq" (ورق) is paper. The code, copy and art are Casho's own; Waraq started from Beit's components for the behaviour (cart, quick view, wishlist, search, reviews, policies) and redraws every surface.

## Principles
1. **Neutral words, stationery look.** No copy assumes books or school: search is «ابحث في المتجر», sections say «منتج», titles are generic. The stationery is in the drawing, so a perfume or phone store can wear it too.
2. **The open notebook.** The default hero (`sections/Notebook.tsx`, Studio hero `fullscreen`) is two pages on a spiral: a ruled page with a red margin carrying the banner's title, line and buttons and «صفحة ١ من ٣», and a squared page with the banner taped on it **whole** (never cropped, nothing written over it). More banners turn the pages; autoplay stops on hover, focus, reduced motion or the Studio's "no motion". On phones the picture comes first and the spiral runs along the top. With no banners (or `minimal`) the same notebook shows the store's name and up to three of its products as taped polaroids.
3. **Sticky notes.** Categories (Studio `square`, the default) are colored notes, a little crooked, each held by a strip of tape (`StickyNote` in `sections/Categories.tsx`): the category's picture whole on it, the name written by hand, "N منتج · من X". Pointing at one straightens and lifts it. A swipe row on phones.
4. **Index cards.** The default product card has a red rule along its top and faint blue lines under the words, and lifts a little when pointed at.
5. **One mark per title.** Every section title gets a highlighter swipe behind its last word or two (`Highlighted` in `ui.tsx`, `--wq-hl` from the accent), with a hand-written margin note over it (`Kicker`). The hero uses a pen-stroke underline (`Rule`). The footer is the notebook's back cover: torn from the pad along its top (`RuleEdge`) with an elastic band down its end edge. The offer strip is a strip of washi tape.
6. **Color has jobs.** `--primary` fills buttons, "جديد" tags and the ink band (deals, footer). `--accent` is the red pen: the margin lines, the pen stroke, the highlighter, the elastic band. Sale is always coral. Surfaces are mixed from background / foreground, so the merchant's colors carry the page. Sticky notes keep their own pastel papers (yellow, blue, pink, green, lilac, orange), a little deeper at night.
7. **Light and dark are one design.** The preset is `adaptive`: brand colors reach both appearances, surfaces only the one they were picked in. At night the desk turns navy and the primary becomes a marker yellow.

## Optional extras (each can be turned off)

| Extra | Where | Off |
|---|---|---|
| **شكل الكتب** (`layout.books`, Studio → التصميم → خاص بالثيم, on by default) | A product whose «خصائص مخصصة» give an author, a publisher or an ISBN (`lib/products/books.ts`, pure, tested) stands on its card plate as a 2:3 cover with a spine and page edges, with «تأليف …» under its name; its page gets «بيانات الكتاب», a ruled library card with the author, translator, publisher, pages, cover, edition, year, language, ISBN and age, only the ones the merchant wrote. Those rows leave the details list. Anything else (a notebook, a pen) is a plain product. | `data-books="off"` on the store root (CSS only): no cover, no author line, no card, and the rows go back to the details list. |
| **جهّز طلبك** (home section `showSupplyList`, this theme only) | A ruled checklist with one in-stock product without sizes or colors from each category (best sellers first, then featured, then the newest; 3 to 8 items, `lib/supply.ts`, tested), all ticked. The shopper unticks what they don't need, sees the total, and adds the rest with the store's own cart action, one by one, so stock and prices are checked as usual. Fewer than 3 → nothing on the store, a hint in the Studio. | Hide the section in the Studio. |

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `default` (theme default) / `centered` / `compact` | the mark on the start with links and a mega menu / the mark in the middle / the mark, a wide search field and the icons |
| Hero `fullscreen` (default) / `split` / `compact` / `minimal` | the open notebook / the banner's words beside its picture, kept whole / the store's name over a row of banner cards / the welcome notebook (also used with no banners) |
| Product card `default` / `minimal` / `elegant` / `bold` | the index card / bare with a round add button on the photo / centered copy / ink card (`[data-card]`) |
| Category shape `square` (default) / `circle` / `pill` | sticky notes / round thumbnails / a row of name pills |
| Buttons `rounded` (default) / `sharp` / `pill` | `--store-btn-radius` |
| Image ratio (default square), grid columns | `--store-img-ratio` (product photos; a book keeps the card's ratio and stands on it), `--store-grid-cols` |
| Density (default) | `[data-density]` → section rhythm and gaps |
| Motion `none` / `subtle` (default) / `dynamic` | still: the pages don't turn, the notes don't straighten (`motionOff()`) / fades as sections scroll in / adds travel to the reveals |
| Colors, radius, font | primary → buttons and the ink band, accent → the red pen; the store font sets body text, prices and numbers (`--wq-num`), Reem Kufi (`--font-waraq-display`) headings, Marhey (`--font-waraq-hand`) the margin notes |

Every other home section is a standard one, so a merchant moving from another theme keeps their content and order (`constants/store-themes.waraq.test.ts`). A demo store: `node scripts/seed-waraq-demo.mjs` (books carry their author and publisher in their details; the titles and names are made up).
