# Casho landing — design notes

The marketing page at `/` (app/(welcome)/page.tsx). Apple-style: full-bleed
sections alternating light / dark, one idea per section. Tokens and glass
recipes live in `apple.css` (scoped under `.al`); the hero has its own
`hero-blueprint.css`.

## Hero — a blueprint on brand blue (HeroBlueprint.tsx, `hero-blueprint.css`)

Picked 2026-12-15 from rendered mockups (blue poster / blueprint / word reel / theme
wall): the user asked to merge the poster and the blueprint, chose variant A, then asked
for a smaller Casho arrow, a white navbar logo and "شغلك" instead of "بيزنسك". The only
hero that isn't white: `#1447e6` in both themes (a touch deeper in dark), white ink.

- **Copy** (copy `blueprint`): badge → /compare/shopify, a three-line h1
  ("شغلك كله، / متركّب على / سيستم واحد." — the last line in `--hb-dim`), one line of
  pitch, a white CTA + an outlined "شوف الأسعار", the trial note. A radial of the hero's
  own blue sits behind the copy so the grid fades out under the words.
- **The drawing**: five floors (shipping → payments → stock → till → online store),
  CSS 3D (`rotateX(58deg) rotateZ(-45deg)`, each floor `translateZ(--z)`), white line art
  on `--hb-face`; the top floor is white with blue ink. Dashed posts up the left and right
  corners. Everything is in `em` on a 720 × 740 sheet whose font-size is `100cqw / 720`
  of the figure, so it scales as one piece. A floor's left corner is at
  (268, 610 − 0.848·z), which is where its callout's lead ends; callouts stay flush with
  the lead (physical right) in both languages, and drop their notes under 480px.
- **The Casho mark** (`/white-logo.svg`, 12% white) rises from under the building's foot.
  It was larger and behind the callouts in the mockup; the user found that crowded.
- **Sheet details**: a white grid (120 / 24 px), crop marks in the corners and a title
  block (sheet / project / path) at the bottom on desktop ≥ 760px tall.
- **Motion**: the h1 only moves (LCP); the floors spread from a closed stack bottom-first,
  callouts follow, then the sheet floats ±6em. All off under reduced motion.
- **Navbar**: the hero carries `.al-blue`; `AnimatedNavbarShell` adds `.al-nav-blue` while
  it's beneath the bar → white text, the white mark (`.al-brand-mark-white` in
  `NavbarBrand`), a white "ابدأ مجانًا", blue glass once scrolled. The Product flyout
  (`.al-flyout`) keeps the page's own ink whatever the bar is tinted to.
- Inline style values are rounded / stringified (`--i`, callout `top`): the browser
  normalises long decimals and hydration compares strings.
- `HeroName` (typed store name), `HeroClaim`, `HeroNumber` and `HeroGrow` /
  `GrowthBoard` are earlier heroes, kept unused for rollback.

## Tokens

| Token | Light | Dark |
|---|---|---|
| `--al-bg` | `#ffffff` | `#000000` |
| `--al-text` | `#1d1d1f` | `#f5f5f7` |
| `--al-muted` | `#6e6e73` | `#a1a1a6` |
| `--al-tint` (brand) | `#1447e6` | `#3366ff` |
| `--al-new` (badge accent) | `#b64400` | `#ff9f45` |

One accent: the brand blue. Headline emphasis uses `.al-gradient-text`
(deep navy → brand → light brand, never purple). Ink (`--al-text`) is the
second "colour" wherever the shop / till appears; blue is online.

## Type

Cairo (Arabic + Latin), weights 400 / 600 / 700. `globals.css` forces
`font-light` on `*`; inside `.al` weights inherit again. Never letter-space
Arabic — tracking rules are `[dir="ltr"]` only. Numbers are Latin digits with
`tabular-nums`.

## One system for every section

Every section below the hero uses the same parts — don't give a section its
own header, card or spacing style.

- **Header**: `SectionHead.tsx` — eyebrow, a two-tone headline (the claim in
  ink, the second beat in gray via `accent`), one subhead (max 600px). The blue
  gradient (`emphasis="gradient"`) is only for brand moments: the hero's last
  line, the POS stage, the Sharks teaser and the final CTA.
- **Rhythm**: sections alternate white (`.al-section`) and gray
  (`.al-section-surface`), black (`.al-dark`) for brand moments. Current order:
  hero (brand blue) → POS stage (black) → features (white) → themes (gray) →
  examples (white) → Sharks (black) → pricing (gray) → FAQ (white) → CTA (black).
- **Tiles**: `.al-tile` is always the other tone of its section (gray on
  white, white on gray), so it needs no border or shadow. `.al-well` is a tray
  inside a tile. Only depicted screens (theme previews, example browser frames)
  get a hairline / soft shadow.
- **Radii**: `--al-r-lg` 28 (tiles, panels), `--al-r-md` 18 (framed screens),
  `--al-r-sm` 12 (wells).
- **Spacing**: `.al-section` padding everywhere; `.al-body` is the one gap
  between a header and its content.
- **Captions under a picture**: `.al-item-title` / `.al-item-note`.
- **Controls**: `.al-btn-filled` (one per view), `.al-btn-gray`, `.al-link`,
  `.al-icon-btn`, `.al-chip`.
- **FAQ**: `FaqList` (the home page's and Casho Themes').
- **Inner pages** (about, contact, legal, blog, in `(pages)/`): `.al .al-page` from
  their layout, `.al-page-title` / `.al-page-h2`, the same tiles, buttons and chips,
  `.al-field` for search.
- **Promo colour**: `--al-new` (orange) for "most popular", "save x%" — no green.

## Section 2 — the POS stage (PosStage.tsx, `pos-stage.css`)

"كاشير لمحلك. متجر لعملائك. / والاتنين سيستم واحد." on black, Apple product-page
style: the Casho POS on a tablet and the online store on a phone, both showing the
same product (the black tee) from the same stock, over a soft blue floor light.
Picked 2026-11-15 from three rendered directions (split-flap board / this stage /
a 48-piece shelf) after the split dark/light panel with one number was rejected.

- **The drawing**: the devices are `aria-hidden` (the canvas carries one
  `aria-label`). Everything is drawn in design pixels — `--p` is one pixel of a
  1240-wide frame (container query units), each device draws with `--u` — so the
  stage scales like a picture. Phones (container < 700px): a 1000-wide frame, the
  tablet across the top and the phone drawn ×1.45 over its start corner; the live
  chip moves above the stage.
- **The till** mirrors the real POS: barcode search, open shift, category chips,
  product cards with "متاح N", a receipt with discount, cash / Visa / Vodafone Cash
  and "ادفع واطبع الفاتورة". **The phone** is a storefront product page (sizes,
  "متاح N قطعة", add to bag).
- **Live**: once 30% on screen, six events run 3.4s apart (`EVENTS`): a till sale
  presses Pay, shows "اتدفعت واتطبعت · فاتورة #…" and the receipt number moves
  on; an online order drops a frosted notice on the till and the phone's button
  turns to "اتطلب". Each one ticks the tee's stock on both screens (44 → 38) with a
  brief blue highlight, and the chip says what happened ("بيعة من الكاشير · اتحدّث
  المتجر"; chip icon ink = shop, blue = online). Paused off screen and in hidden
  tabs; reduced motion gets the still stage.
- **Specs** under the stage (barcode and receipts, shifts and drawer, one stock,
  returns and discounts) — all real POS features; keep them that way.
- `SyncSection.tsx` (and its `ss-*` CSS / `sync` copy) is the earlier section 2,
  kept unused for rollback.

## Pricing (ApplePricing.tsx) — Apple One cards

Plans are **Starter / Growth / Scale** (English in both languages; the DB keys
stay SILVER / GOLD / PLATINUM — internal, wired into the trial, sales
commissions and checkout) plus **Enterprise (soon)**, which has no DB row.

- The plans as separate, roomy tiles (`.plans` / `.plan`): one column (max
  560px) below 1080px, side by side from 1080px (3 plans ≈ 370px each — 4 in
  a row was too narrow). Each: a centred head (the plan's tier icon from
  `components/plans/tier-glyph.tsx` — the same icon as the dashboard — name,
  tagline, price, one full-width button) over a list of app-icon feature rows
  (`feature-icons.tsx`, keyed by feature key, display only).
- The most popular plan (`HIGHLIGHTED_PLAN`, Growth) is the brand-blue tile:
  white text, white tier icon, white button with blue label, feature icons as
  white glass (the colourful icons clash on blue).
- Rows: the limits that differ between plans first ("لحد 3", "غير محدود"),
  then only what's new against the previous plan ("كل اللي في Starter، وكمان"),
  falling back to the full list if a plan doesn't include everything before it.
  All from the DB; BOOLEAN features never show a limit.
- Enterprise: a wide frosted-glass card under the plans (`.plan-soon`, stacked
  on phones; `.plan-frost`: blurred brand-light blobs under a white glass
  layer) with sharp text — name, "قريبًا", one sentence, "سعر خاص", one button
  to /contact-us. No promised features.
- "قارن الباقات بالتفصيل" opens Apple's compare table (real plans only).
- Taglines (`pricing.taglines` by plan key) must stay claim-free.
- Rejected (2026-11-12, "سئ جدا ومش احترافي"): one board with plan columns and
  no cards, a dot band across the top, Enterprise with blurred text.

## Motion

Entrances are CSS (they run before hydration): headline lines only translate
(they are the LCP), everything else fades up. Easing
`cubic-bezier(0.16, 1, 0.3, 1)`, no bounce. Loops run only on screen and in a
visible tab; `prefers-reduced-motion` gets the finished state.

## Hero — "ابدأ صغير. كبّر بسرعة. كله على كاشو."

`HeroGrow.tsx` + `GrowthBoard.tsx` + `growth-board-data.ts`.

- The headline sits on the start side. On `lg+` the whole hero behind it is a
  dot-matrix board (canvas); below `lg` the board stacks under the text.
- Lit dots are orders: one dot under the CTA ("ابدأ من هنا"), compounding
  toward the far side into today's column. Blue = online, ink = the shop,
  stacked in the same columns (one business, one place). Unlit dots run to the
  screen edges and fade toward the headline.
- Flags mark what the store added while growing (online payments, the shop,
  shipping, a domain, a second branch). They are placed at runtime around the
  headline's actual text lines and each other; one that doesn't fit is
  dropped (lower `priority` first). Today's card always wins.
- Live: after the build, an order drops into today's column every 2.6 s and
  today's numbers tick. Hover / tap a column for its month and numbers.
- The story is deterministic (seeded) — change it in `growth-board-data.ts`
  (milestones, `SHOP_OPENS`, `GROWTH`, seasonal bumps); covered by
  `growth-board-data.test.ts`.

## What didn't work before (don't repeat)

Split hero with a product-UI mockup and floating glass cards; glossy CG
(prism, liquid drops); cute literal objects (receipt printer); a thin line
drawing with lots of white ("تقليدي / فاضي"); a centered headline with small
inline objects over a claim bar (HeroClaim, "تقليدي جدا جدا").

_Last updated: 2026-12-09 — the hero is HeroName (the visitor's store name, huge, in the brand gradient)._
