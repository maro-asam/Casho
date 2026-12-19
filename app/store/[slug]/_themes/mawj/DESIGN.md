# Casho Mawj (كاشو موج) — design system

A theme made for one store: **mawj** (`mawj.casho.store`), a sea-brand accessories and mugs shop with a script "Mawj" mark, a wave and a shell. The preset is `onlyForStores: ["mawj"]`, so only that store lists it in its theme pickers (Studio, `/dashboard/apps/themes`). Onboarding never offers it, and `SelectThemePresetAction` / `UpdateStoreThemeAction` refuse it for any other store (`isPresetOpenTo` in `constants/store-themes.ts`). A store that is already on it keeps it. The code, copy and art are Casho's own. "Mawj" (موج) means waves.

It began from Casho Nesma (`../nesma/`), the "show the merchant's art whole" theme, and keeps every rule of it. The difference is that Mawj is the merchant's own shore instead of a neutral page. Themes never import from each other, so it's a copy with its own `mw-` classes.

## Principles
1. **The merchant's picture is the design.** It's the same rule as Nesma. Banners, category art, collection art and the custom banner are plain `<img>` at their own width and height, never `object-cover` and never forced to a ratio. A phone version (`mobileImage`) swaps in under 768px. Product photos (`PlateImage fit="whole"`, the PDP gallery and the zoom) are `object-contain`, so a designed square product ad with words in it isn't trimmed either. `ArtShape` reads the art's shape: wide art gets fewer, larger columns, three at ≥1024 when there are exactly three, and a sliding row on a phone's home page.
2. **The shore is the signature.** `Sea` (`ui.tsx`) is three wave layers that drift sideways at different speeds (28s / 19s reversed / 40s, 2880-wide paths moved by −50%). It sits under the hero (the sea-foam `mw-shore`), above and below the deep-sea deals band (`mw-deep`), and at the top of the footer. The front wave is the color of what comes next (`--mw-sea-to`, default `--mw-page`, resolved once at the root, so ink scopes keep the page color). `motionOff()` / `[data-motion="none"]` / reduced motion stop it. `Shell` (a scallop) marks kickers, the offer strip's separators, the logo ring and the gift card's stamp. `Wave` stays under section titles.
3. **Postcards and shells.** Each category picture sits whole on a postcard (white frame, soft shadow, a dashed sea "go" circle, the name in Baloo). Postcards tilt ±0.7° on desktop and straighten on hover. Product cards are white shells with padding and a lift on hover. The default card has a filled "أضف للسلة" (or "اختار") across its foot, and minimal stays bare with a round add button over the photo.
4. **Gifts are part of the store.** Mawj sells things people give, so the product page has Farha's gift card (`product/GiftNote.tsx`): to / message / from, all optional, with a postcard preview. It rides on the cart line's `selectedFeatures` (`GIFT_TO_KEY` / `GIFT_MESSAGE_KEY` / `GIFT_FROM_KEY`), so the cart, order page, invoice and emails show it. It is opt-in: off by default, shown only once the merchant turns on the Studio switch `layout.giftNote`.
5. **Shop by category in place.** "وصل حديثًا" is a tabbed shelf (`sections/TabbedShelf.tsx`): "الكل" plus each category that has products in the loaded set, with counts. The "عرض الكل" link follows the tab. "مختارات {store}" carries the store's name.
6. **Color has jobs.** `--primary` (navy `#234a6e`) fills buttons, tags and the deep sea (`--mw-inkband`, primary deepened toward `#021020`). `--accent` (sea blue) is the waves, kickers and the shell marks. Foam (`--mw-foam`), sand (`--mw-sand`) and shell (`--mw-shell`) are mixed from the merchant's colors. A sale is coral (`#d24b36`).
7. **Light and dark are one design.** The preset is `adaptive`. In dark the page is night sea (`#0a1725`), the primary turns sand (`#f3e5cd`, so buttons are sand with navy text), and the waves and foam follow. Brand colors apply to both appearances, and page colors only to the one they were picked in.
8. **Rounded and friendly type.** Baloo Bhaijaan 2 (`--font-mawj-display`) sets headings, prices and numbers, close to the round script of the mark. The store font sets the body.

## Signature pieces
- **The shore hero** (`fullscreen`, the default): sea-foam behind the merchant's banners whole in a white photo frame, sliding every 6s, with the sea under it. With no banner pictures it falls back to the welcome (name, description, buttons and a window of products).
- **Deep-sea deals**: in-stock products with a real discount, best first, between two seas, with the optional countdown.
- **Postcard categories**, the **tabbed new-arrivals shelf** and the **gift card** above.
- **Footer**: the sea rolls in at its top edge.

## The Studio drives the layout

| Studio setting | Effect |
|---|---|
| Navbar `default` (theme default) / `centered` / `compact` | the mark (logo in a shell ring) on the start with the links and a mega menu / the mark in the middle with the links split around it / the mark, a wide search field and the icons |
| Hero `fullscreen` (default) / `split` / `compact` / `minimal` | the shore: banners whole, sliding / one banner beside its headline and buttons / the store's name over a row of banner cards / the welcome: name, description and a window of products. Every style has the sea under it |
| Product card `default` (theme default) / `minimal` / `elegant` / `bold` | a white shell with a filled add button / bare, a round add button over the photo / centered copy, a solid add button / a navy card with light text (`[data-card]` on the store root) |
| Category shape `square` (default) / `circle` / `pill` | postcards with each picture whole / round thumbnails (cropped to the circle, by choice) / one row of name pills with the count |
| Buttons `pill` (default) / `rounded` / `sharp` | `--store-btn-radius` |
| Image ratio (default square), grid columns (default 4) | `--store-img-ratio` (product frames; the picture inside is shown whole), `--store-grid-cols` |
| Density | `[data-density]` → section rhythm and gaps |
| Motion `none` / `subtle` (default) / `dynamic` | still: no drift, the offer strip stops, the hero doesn't advance / the sea drifts, fades on scroll / the whole sea drifts faster (`--mw-tide: 0.65`), travel on the reveals |
| Colors, radius, font | primary → buttons, tags and the deep sea; accent → waves, kickers and shells; secondary → foam and plates; radius (default 1.25rem) scales every corner; the store font sets the body |
| Gift card (`layout.giftNote`, off by default) | the gift card on the product page |

The home sections are all standard ones, so the store keeps its content and order when it switches. Tests: `constants/store-themes.mawj.test.ts` (the lock, the defaults, the dark tokens).
