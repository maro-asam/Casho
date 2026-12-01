// Photos of the onboarding sample catalogs (lib/demo-data/kits.ts), by kit.
//
// Source: Burst by Shopify (burst.shopify.com) — real photos by working
// photographers, free for commercial use, no attribution needed (the licence
// only forbids reselling the photos themselves). No Unsplash, nothing made by
// AI. Each kit keeps to a few studio series (one backdrop, one light) so the
// sample store reads as one brand's own shoot.
//
// Every entry: key → [burst slug, crop, focal point [x, y] (0–1), zoom].
//   product  1400×1400  square, like every theme's default card
//   square   1000×1000  category tiles
//   wide     2400×1200  banner on a computer
//   tall     1080×1440  banner on a phone (Banner.mobileImage)
// zoom > 1 crops tighter around the focal point.

export const KIT_PHOTOS = {
  fashion: {
    // ── Men: three hoodie shoots + basics on the white-brick wall ──
    "hoodie-set-1": ["matching-hoodie-and-sweatpants", "product", [0.5, 0.33]],
    "hoodie-set-2": ["man-on-stool-in-hoodie-and-sweatpants", "product", [0.5, 0.5]],
    "hoodie-set-3": ["close-up-grey-marl-hoodie", "product", [0.4, 0.55]],
    "hoodie-set-4": ["man-in-hoodie-sits-with-hand-to-chin", "product", [0.5, 0.4]],
    "hoodie-beige-1": ["model-in-latte-colored-hoodie", "product", [0.5, 0.4]],
    "hoodie-beige-2": ["man-in-tan-hoodie-looks-up-at-camera", "product", [0.5, 0.4]],
    "hoodie-beige-3": ["close-up-of-man-in-tan-hoodie", "product", [0.5, 0.45]],
    "hoodie-beige-4": ["man-in-white-and-light-tan-outfit", "product", [0.5, 0.45]],
    "hoodie-navy-1": ["casual-fall-mens-fashion", "product", [0.58, 0.45]],
    "hoodie-navy-2": ["fall-mens-casual-hoodie-fashion", "product", [0.5, 0.5]],
    "hoodie-navy-3": ["man-leans-on-railing-in-fall-fashion", "product", [0.5, 0.5]],
    "tee-navy": ["blue-t-shirt", "product", [0.5, 0.5]],
    "tee-blue": ["cobalt-blue-t-shirt", "product", [0.5, 0.5]],
    "tee-green": ["green-t-shirt", "product", [0.5, 0.5]],
    "tee-charcoal": ["grey-t-shirt", "product", [0.5, 0.5]],
    "tee-purple": ["purple-t-shirt", "product", [0.5, 0.5]],
    "tee-red": ["red-t-shirt", "product", [0.5, 0.5]],
    "tee-teal": ["teal-t-shirt", "product", [0.5, 0.5]],
    "sneaker-black-1": ["pair-of-all-black-sneakers", "product", [0.5, 0.55]],
    "sneaker-black-2": ["pair-of-black-sneakers-back", "product", [0.5, 0.55]],
    "sneaker-sole-1": ["pair-of-black-and-white-sneakers", "product", [0.5, 0.55]],

    // ── Women: the grey-backdrop studio ──
    "dress-red-1": ["ruffled-red-dress", "product", [0.5, 0.42]],
    "dress-red-2": ["off-shoulder-red-cocktail-dress", "product", [0.5, 0.45]],
    "dress-red-3": ["red-cocktail-dress", "product", [0.5, 0.45]],
    "shirt-rose-1": ["embroidered-womens-top", "product", [0.5, 0.45]],
    "shirt-rose-2": ["rose-stitched-on-sleeve", "product", [0.5, 0.5]],
    "shirt-blue-1": ["light-blue-womens-blouse", "product", [0.5, 0.45]],
    "shirt-blue-2": ["powder-blue-womens-blouse", "product", [0.5, 0.45]],
    "shirt-blue-3": ["baby-blue-womens-top", "product", [0.5, 0.5]],
    "lace-black-1": ["black-lace-womens-top", "product", [0.5, 0.45]],
    "lace-black-2": ["black-lace-sleeve", "product", [0.5, 0.5]],
    "lace-white-1": ["white-lace-layered-tee", "product", [0.5, 0.45]],
    "lace-white-2": ["sleeve-detail-lace-top", "product", [0.5, 0.5]],
    "lace-white-3": ["lace-top-detail", "product", [0.5, 0.5]],
    "ringer-1": ["simple-red-t-shirt", "product", [0.5, 0.45]],
    "ringer-2": ["red-tee-with-pocket", "product", [0.5, 0.5]],

    // ── Bags: the white-brick wall, worn on the red-brick street ──
    "bag-chain-1": ["bright-red-purse-with-gold", "product", [0.5, 0.5]],
    "bag-chain-2": ["red-purse-with-gold-chain", "product", [0.5, 0.5]],
    "bag-chain-3": ["red-handbag-with-gold-detail", "product", [0.5, 0.5]],
    "bag-tote-1": ["black-over-the-shoulder-bag", "product", [0.5, 0.5]],
    "bag-tote-2": ["black-tote-with-strap-options", "product", [0.5, 0.5]],
    "bag-envelope-1": ["brown-purse-with-shoulder-strap", "product", [0.5, 0.5]],
    "bag-envelope-2": ["light-brown-clutch", "product", [0.5, 0.5]],
    "bag-saddle-1": ["pale-pink-sachel", "product", [0.5, 0.5]],
    "bag-saddle-2": ["light-pink-purse", "product", [0.5, 0.5]],
    "backpack-1": ["backpack-in-black", "product", [0.5, 0.5]],
    "backpack-2": ["black-fashion-backpack", "product", [0.5, 0.5]],
    "backpack-3": ["casual-black-backpack", "product", [0.5, 0.5]],
    "backpack-flap-1": ["gold-zipper-on-black-fashion-backpack", "product", [0.5, 0.5]],
    "backpack-flap-2": ["black-gold-fashion-backpack", "product", [0.5, 0.5]],
    "backpack-flap-3": ["woman-holding-black-fashion-bag", "product", [0.5, 0.5]],

    // ── Accessories: scarves on the grey backdrop, the cap ──
    "scarf-bird-1": ["tucan-scarf", "product", [0.5, 0.5]],
    "scarf-bird-2": ["bird-scarf-product", "product", [0.5, 0.5]],
    "scarf-stripe-1": ["stripes-and-spots-scarf", "product", [0.5, 0.5]],
    "scarf-stripe-2": ["blue-and-orange-scarf-product", "product", [0.5, 0.5]],
    "shawl-1": ["peach-and-grey-scarf-product", "product", [0.5, 0.5]],
    "shawl-2": ["yellow-and-grey-scarf-product", "product", [0.5, 0.5]],
    "cap-1": ["tan-colored-hat-on-monochrome-background", "product", [0.5, 0.55]],

    // ── Categories ──
    "cat-men": ["matching-hoodie-and-sweatpants", "square", [0.5, 0.4]],
    "cat-women": ["ruffled-red-dress", "square", [0.5, 0.45]],
    "cat-bags": ["red-purse-with-gold-chain", "square", [0.5, 0.5]],
    "cat-accessories": ["bird-scarf-product", "square", [0.5, 0.5]],

    // ── Banners ──
    "banner-winter": ["fall-mens-casual-hoodie-fashion", "wide", [0.5, 0.45]],
    "banner-winter-tall": ["casual-fall-mens-fashion", "tall", [0.6, 0.5]],
    "banner-dresses": ["ruffled-red-dress", "wide", [0.5, 0.45]],
    "banner-dresses-tall": ["ruffled-red-dress", "tall", [0.5, 0.45]],
    "banner-bags": ["red-purse-with-gold-chain", "wide", [0.5, 0.85]],
    "banner-bags-tall": ["red-purse-with-gold-chain", "tall", [0.55, 0.5]],
  },
};
