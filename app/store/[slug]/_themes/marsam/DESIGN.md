# Casho Marsam (كاشو مَرسم) — design notes

**The store as a design file.** Built for graphic designers, studios and anyone selling digital work (services, templates, files), and neutral enough for any store: nothing service-specific shows unless the product's own details ask for it.

## Language
- **Canvas** — the page is a canvas gray with a faint dot grid (`--ms-dots`); hero, PDP gallery and category heroes carry rulers (`Ruler`) on their edges.
- **Frames** — every product, category and hero image is a frame: its name printed above it in mono (`# الاسم`), the work filling it, a hairline edge.
- **Selection** — hover (or a fixed "selected" frame) draws the selection box: an accent outline with four square handles (`Handles`). The **dimension badge** (`DimBadge`) under a selected frame carries the price on cards, the page count in the gallery.
- **Collaborators** — pointer + name tag (`Cursor`): the store's name in the accent, "أنت" in pink; they drift when there's motion.
- **Pen tool** — the hero's bezier path, the process section's path through four anchor points with their handles.
- **Redlines** — stats measured with dimension lines; the about frame annotated with spacing marks.
- **Comments** — reviews and testimonials are comment bubbles with avatar pins.
- **Components** — "why us" cards wear the dashed purple outline of a main component.
- Type: Readex Pro (Arabic, `HEXP` expansion axis on display sizes) + Bricolage Grotesque (Latin) for display, JetBrains Mono for labels and numbers, the merchant's store font for body.

## Colors
Adaptive (light + dark). Surfaces mix from `background` / `foreground`; the selection (outlines, handles, badges, cart button, ticker) is `accent`; buttons are `primary`. Ink bands (`data-tone="ink"`: deals, stats, join, footer, bold cards) swap the pair and lift the accent (`--ms-sel-hi`). Fixed decorative hues: collaborator pink `#ff4fa3`, lime `#b6f23a` (new tag), component purple `#9747ff`.

## Reads from the merchant's data (lib/service.ts)
Product «خصائص مخصصة» keys, Arabic or English, any digits: مدة التسليم / التعديلات / المقترحات / الملفات / يشمل / البرامج / الترخيص. A product with a delivery time, revisions or concepts is a **service**: cards show delivery + revisions, the PDP inspector shows them as property fields with file chips, a timeline with the product's own numbers, and (Studio `layout.brief`, on by default) the brief — brand name + idea — rides on the cart line as `selectedFeatures.brandName` / `brief` (brief up to 400 chars). `isDigital` products say "تسليم رقمي" instead of shipping.

## Own sections
- `showProcess` — four steps on a pen path; copy adapts: services, downloads (all digital) or shipped products.
- `showPackages` — tiers of one product side by side (same category + same first word, else the category with the most self-describing products), cheapest first, a row per detail any of them gives; the most expensive of 3+ is outlined as "الأشمل".

## Studio drives the layout
| Control | Marsam |
| --- | --- |
| Navbar | default = app bar with tool-tab links and the blue cart; centered = mark in the middle, links under; compact = a floating toolbar with a search field |
| Hero | split = the canvas (headline in a selection box, frames, pen path, pointers); fullscreen = full-screen artboards with a timeline; compact = the film strip; minimal = the type specimen between guides |
| Product card | default = frame + price badge; minimal = no label, no badge, price under the name; bold = ink artboard; elegant = whole card as a white artboard, centered |
| Category shape | square = frames (theme default); circle = swatches; pill = the layers panel with a hover preview |
| Buttons | `--store-btn-radius` (rounded by default) |
| Image ratio, columns, density | `--store-img-ratio` (portrait by default), `--store-grid-cols`, `data-density` |
| Motion | `data-motion`: none stops pointers, ticker, film strip and reveals; dynamic floats the hero frames |
