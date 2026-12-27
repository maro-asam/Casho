# Casho Warsha (كاشو ورشة) — design system

A storefront for auto parts, and for anything bought by what it fits (phone parts, printer cartridges, appliance spares). The workshop: a graphite bar with a wide search field, a riveted steel plate that asks for the make, model and year, catalogue sheets for cards, drawers for categories, ruled data sheets on the product page, and one signal color. Light and dark. It started from Clothes' components for behaviour (cart, quick view, wishlist, search, reviews, policies) and redraws the surfaces.

## Principles
1. **Does it fit mine?** is the first question, so it is answered everywhere: the finder on the home page, the saved model in the header, «يناسبك» on cards, the check above the buy button, the table of models under it.
2. **Any store can use it.** The copy names no field. Every fitment piece reads the products' own details and is absent without them; the finder needs at least two models to choose between. A clothing store on this theme never sees a word about models.
3. **Only the merchant's word.** A model that isn't on a product's list is «مش في قايمة المنتج ده» with an ask-on-WhatsApp button, never "doesn't fit".
4. **One signal.** `--accent` marks what to press (search, finder, add) and is never decoration on text.

## Fitment (`lib/products/fitment.ts`, tested)
A detail (product form → «خصائص مخصصة») named «يناسب», «التوافق», «متوافق مع», "Fits" or "Compatible with", with a list split by commas: `تويوتا كورولا 2014-2019، سكودا أوكتافيا A7 2013+`. First word = make (known two and three-word makes are kept whole), the rest = model, years optional. «كل …» / "universal" fits everything. Spellings are folded for matching (أ / ا, ة / ه, digits). A theme that sets `usesFitment` gets `finder` on its home page; `/products?fit=make~model~year` filters the listing for any theme.

## Signature pieces
- **Finder plate** (`sections/FitFinder.tsx`, section `showFitFinder`, this theme only): rides over the bottom of the hero when it comes right after it. The same form opens from the header chip and the product page (`fit/FinderDialog.tsx`).
- **Saved model** (`fit/use-ride.ts`): up to 4, in the shopper's browser, the last one in use.
- **Brands** (`sections/Brands.tsx`, section `showBrands`, this theme only): names and real counts, no borrowed logos.
- **Search**: name, brand or SKU / part number (`lib/products/search.ts`, for every theme).
- **Product page**: part number to copy, `FitCheck`, then `SpecSheet` (details as ruled lines beside the models it fits).

## Theme switches (Studio → المميزات)

| Switch | Off |
|---|---|
| `layout.fitCheck` | `data-fit="off"` on the store root hides the chip, the badges and the check (CSS) |
| `layout.stickyBuy` | `data-sticky-buy="off"` |
| `layout.stockCount` | `data-stock-count="off"` |

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `compact` (theme default) / `default` / `centered` | wide search over a rail of sections / links in the bar / mark centered with a service row |
| Hero `fullscreen` (default) / `split` / `compact` / `minimal` | slideshow / two halves / three captioned frames / the name with three products (also without banners) |
| Product card `default` (default) / `minimal` / `elegant` / `bold` | catalogue sheet / no frame / centered / ink |
| Category shape `square` (default) / `circle` / `pill` | parts drawers / round photos / a row of names |
| Buttons, image ratio, columns, density, motion, colors, radius, font | as in every theme |

Demo store: `node scripts/seed-warsha-demo.mjs` (`--showcase` also lists it on the landing page). Real parts, part numbers and prices from Egyptian shops; the source is on each row.
