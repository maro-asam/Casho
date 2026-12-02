// Catalog of the "naseej" showcase store («نسيج»): an everyday clothing
// brand — linen and cotton for women and men — on the Casho Hendam theme.
//
// Pieces are generic (no brand names or logos). Each carries its fabric and
// care on Product.attributes (الخامة، القَصّة، العناية…), which Hendam shows
// under «الخامة والعناية». Letter sizes drive Hendam's size guide and the
// "اعرف مقاسك" finder. Prices are EGP (Product.price is pounds, not piasters)
// in the range Egyptian local clothing brands list in late 2026 — a demo,
// not a quote.
//
// Photos: Unsplash (free licence, hotlinked like the other showcase stores),
// each picked by eye. Most pieces come from one studio series on a white
// background (engin akyurt); where Unsplash has a second view of the same
// piece it's the hover photo, otherwise the hover is a closer crop of the
// same photo — never a different garment.

export const SLUG = "naseej";

const UNSPLASH = "https://images.unsplash.com/photo-";
/** 3:4 product crop around a focal point (`z` zooms in for a detail view). */
export const portrait = (id, [x, y] = [0.5, 0.5], z = 1, w = 1000) =>
  `${UNSPLASH}${id}?w=${w}&h=${Math.round((w * 4) / 3)}&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}${z > 1 ? `&fp-z=${z}` : ""}&q=80&auto=format`;
export const wide = (id, [x, y] = [0.5, 0.5]) => `${UNSPLASH}${id}?w=2400&h=1350&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&q=80&auto=format`;
export const tall = (id, [x, y] = [0.5, 0.5]) => `${UNSPLASH}${id}?w=1000&h=1500&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&q=80&auto=format`;

export const CATEGORIES = [
  { key: "dresses", name: "فساتين", photo: ["1789110520302-3df8ce0410f0", [0.5, 0.45]] },
  { key: "tops", name: "قمصان وبلوزات", photo: ["1752825609278-f9696bc9d7bd", [0.5, 0.4]] },
  { key: "bottoms", name: "بناطيل وجيبات", photo: ["1789110520665-f07353f0afbe", [0.5, 0.5]] },
  { key: "outer", name: "جواكت وبالطوهات", photo: ["1773955130654-88b0f92118d2", [0.5, 0.4]] },
  { key: "men", name: "رجالي", photo: ["1792007195189-680db6f5b06a", [0.5, 0.4]] },
];

/** A piece's fabric and care as the product form's «خصائص مخصصة» rows. */
const details = (d) =>
  [
    ["الخامة", d.fabric],
    ["القَصّة", d.fit],
    ["الطول", d.length],
    ["العناية", d.care ?? "غسيل على ٣٠ درجة بالمقلوب، كي على حرارة متوسطة"],
    ["بلد الصنع", "مصر"],
  ]
    .filter(([, v]) => v)
    .map(([key, value]) => ({ key, value }));

const W = ["XS", "S", "M", "L", "XL"];
const W2 = ["S", "M", "L", "XL", "XXL"];
const M = ["M", "L", "XL", "XXL"];

/**
 * price / compareAt in EGP, age in days (under 30 = "جديد"), photos =
 * [main, hover] as [unsplash id, focal point, zoom], kg = shipping weight.
 */
export const PRODUCTS = [
  // ── Dresses ──
  {
    slug: "rope-belt-linen-dress", cat: "dresses", featured: true, age: 6, stock: 18, kg: 0.4,
    name: "فستان كتان قصير بحزام حبل", price: 1450,
    photos: [["1789110520302-3df8ce0410f0", [0.5, 0.42]], ["1789110520302-3df8ce0410f0", [0.5, 0.5], 2.2]],
    colors: ["أوف وايت", "بيج", "زيتي"], sizes: W,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "واسعة بحزام", length: "فوق الركبة" }),
    description: "فستان كتان خفيف بأكمام مقصوصة وحزام حبل مضفّر بيتربط على الوسط. واسع ومريح للصيف، وبيبان أحلى مع صندل أو كوتشي أبيض.\n\nالكتان بيبقى أنعم مع كل غسلة، والتكسير الخفيف جزء من جماله.",
  },
  {
    slug: "terracotta-shirt-dress", cat: "dresses", featured: true, age: 12, stock: 14, kg: 0.4,
    name: "فستان قميص تيراكوتا بربطة", price: 1350, compareAt: 1650,
    photos: [["1789110853872-f416085557fa", [0.5, 0.42]], ["1789110853833-bc1a883da2d6", [0.5, 0.42]]],
    colors: ["تيراكوتا", "زيتي"], sizes: W,
    attributes: details({ fabric: "كتان وقطن", fit: "قميص بربطة وسط", length: "لحد الركبة" }),
    description: "فستان قميص بأزرار لتحت وربطة من نفس القماش بتحدد الوسط. لونه الطوبي دافي وبيمشي مع البيج والأبيض.\n\nينفع للشغل والخروجات، ويتلبس مقفول أو مفتوح فوق تيشيرت.",
  },
  {
    slug: "olive-button-dress", cat: "dresses", age: 20, stock: 11, kg: 0.4,
    name: "فستان زيتي بأزرار وحزام حبل", price: 1290,
    photos: [["1789110853844-d1a86b2c5b9b", [0.5, 0.42]], ["1789110853844-d1a86b2c5b9b", [0.5, 0.45], 2.2]],
    colors: ["زيتي", "أسود"], sizes: W,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "مستقيمة بحزام", length: "فوق الركبة" }),
    description: "فستان بدون أكمام بأزرار على الصدر وكشكشة خفيفة على الكتف، وحزام حبل طبيعي.",
  },
  {
    slug: "mint-strap-dress", cat: "dresses", age: 4, stock: 16, kg: 0.35,
    name: "فستان بحمالات نعناعي", price: 1190,
    photos: [["1789110519607-6176d668fb72", [0.5, 0.42]], ["1789110519607-6176d668fb72", [0.5, 0.4], 2.2]],
    colors: ["منت", "بيج"], sizes: W,
    attributes: details({ fabric: "فسكوز وكتان", fit: "واسعة", length: "ميدي" }),
    description: "فستان ميدي بحمالات رفيعة ووسط مكشكش، خفيف وبيتحرك مع المشي. حلو لوحده في الصيف أو فوق تيشيرت أبيض.",
  },
  {
    slug: "lace-trim-slip-dress", cat: "dresses", age: 36, stock: 9, kg: 0.35,
    name: "فستان بيج بحمالات وطرف دانتيل", price: 1250,
    photos: [["1789110519342-6d3f6b07a749", [0.5, 0.42]], ["1789110519342-6d3f6b07a749", [0.5, 0.78], 2.2]],
    colors: ["بيج", "أوف وايت"], sizes: W,
    attributes: details({ fabric: "قطن ١٠٠٪", fit: "مستقيمة", length: "فوق الركبة" }),
    description: "فستان قطن ناعم بحمالات وطرف دانتيل على الديل. بسيط وبيتلبس بأكتر من طريقة.",
  },
  {
    slug: "dotted-midi-dress", cat: "dresses", age: 48, stock: 3, kg: 0.4,
    name: "فستان ميدي أسود منقّط", price: 1550,
    photos: [["1789110853525-d2ad220b08c2", [0.5, 0.42]], ["1789110853525-d2ad220b08c2", [0.5, 0.55], 2.2]],
    colors: ["أسود"], sizes: W,
    attributes: details({ fabric: "شيفون مبطّن", fit: "واسعة بربطة", length: "ميدي" }),
    description: "فستان ميدي بنقط بيضا وأكمام كشكش وديل بطبقات. للسهرات الهادية والعزومات.",
  },
  {
    slug: "sleeveless-linen-midi", cat: "dresses", age: 58, stock: 12, kg: 0.4,
    name: "فستان كتان ميدي بدون أكمام", price: 1390,
    photos: [["1747396206869-75ea57b325ce", [0.5, 0.45]], ["1747396206869-75ea57b325ce", [0.5, 0.5], 2]],
    colors: ["بيج", "أوف وايت"], sizes: W,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "مستقيمة", length: "ميدي" }),
    description: "فستان كتان ميدي بقَصّة مستقيمة ورقبة مدوّرة. قطعة أساسية بتتلبس الصيف كله.",
  },

  // ── Tops & shirts ──
  {
    slug: "relaxed-linen-shirt", cat: "tops", featured: true, age: 8, stock: 26, kg: 0.3,
    name: "قميص كتان واسع أوف وايت", price: 950,
    photos: [["1752825609278-f9696bc9d7bd", [0.5, 0.4]], ["1752825609278-f9696bc9d7bd", [0.45, 0.45], 2]],
    colors: ["أوف وايت", "لبني", "بيج"], sizes: W,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "واسعة (Oversize)" }),
    description: "قميص كتان بأكمام طويلة وقَصّة واسعة، يتلبس مقفول أو مفتوح فوق تيشيرت. من أكتر القطع اللي بتتطلب عندنا.",
  },
  {
    slug: "sleeveless-linen-top", cat: "tops", age: 15, stock: 21, kg: 0.2,
    name: "بلوزة كتان بدون أكمام", price: 690,
    photos: [["1774005906344-57048d3f5856", [0.5, 0.4]], ["1774005906384-0e96e046f614", [0.5, 0.4]]],
    colors: ["أبيض", "بيج"], sizes: W,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "واسعة" }),
    description: "بلوزة كتان خفيفة بدون أكمام وفتحة أزرار من ورا. مع بنطلون كتان بيبقى طقم صيفي كامل.",
  },
  {
    slug: "sky-linen-shirt", cat: "tops", age: 26, stock: 13, kg: 0.3,
    name: "قميص كتان لبني بجيب", price: 990,
    photos: [["1752047763268-e89b8bac8541", [0.5, 0.45]], ["1752047763268-e89b8bac8541", [0.5, 0.55], 2]],
    colors: ["لبني", "أوف وايت"], sizes: W2,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "واسعة بأكمام تتطوي" }),
    description: "قميص كتان لبني بجيب على الصدر وأكمام بتتطوي وتتثبت بزرار. محتشم ومريح، وحلو مع الطرح الفاتحة.",
  },
  {
    slug: "rose-satin-shirt", cat: "tops", featured: true, age: 10, stock: 17, kg: 0.25,
    name: "قميص وردي بأزرار", price: 890, compareAt: 1090,
    photos: [["1786641982679-7bbcddad7c2a", [0.5, 0.3]], ["1786641982527-f14ae5685e6e", [0.5, 0.3]]],
    colors: ["وردي", "أبيض"], sizes: W,
    attributes: details({ fabric: "قطن ساتان", fit: "مستقيمة بأكمام طويلة" }),
    description: "قميص بلون وردي هادي وقماش بلمعة خفيفة، يتلبس جوّه جيبة أو بنطلون عالي.",
  },
  {
    slug: "oversized-white-shirt", cat: "tops", age: 41, stock: 19, kg: 0.3,
    name: "قميص أبيض أوفرسايز", price: 850,
    photos: [["1776633733518-d81137214dc9", [0.5, 0.45]], ["1776633733518-d81137214dc9", [0.5, 0.5], 2]],
    colors: ["أبيض"], sizes: W,
    attributes: details({ fabric: "قطن ١٠٠٪ (بوبلين)", fit: "واسعة (Oversize)", length: "طويل من ورا" }),
    description: "القميص الأبيض اللي بيكمّل أي لبس: قطن بوبلين ناعم وقَصّة واسعة وطول أكبر من ورا.",
  },
  {
    slug: "boxy-white-tee", cat: "tops", age: 3, stock: 40, kg: 0.2,
    name: "تيشيرت قطن أبيض أوفرسايز", price: 450,
    photos: [["1789110520587-73ddefb5941d", [0.5, 0.35]], ["1789110520587-73ddefb5941d", [0.5, 0.35], 2]],
    colors: ["أبيض", "أسود", "بيج"], sizes: W2,
    attributes: details({ fabric: "قطن ١٠٠٪ — ٢٢٠ جرام", fit: "واسعة (Oversize)" }),
    description: "تيشيرت قطن تقيل شوية وقَصّة واسعة بأكتاف نازلة. الأساس اللي بيتلبس مع كل حاجة.",
  },

  // ── Bottoms ──
  {
    slug: "palm-print-trousers", cat: "bottoms", featured: true, age: 7, stock: 15, kg: 0.35,
    name: "بنطلون واسع بطبعة ورق شجر", price: 990,
    photos: [["1789110520665-f07353f0afbe", [0.5, 0.5]], ["1789110520665-f07353f0afbe", [0.5, 0.4], 2.2]],
    colors: ["أحمر", "أسود"], sizes: W,
    attributes: details({ fabric: "فسكوز", fit: "واسعة بوسط أستك", length: "طويل" }),
    description: "بنطلون واسع ساقط بطبعة ورق شجر، وسطه أستك مريح. مع بلوزة سادة بيبقى هو البطل.",
  },
  {
    slug: "geo-wide-trousers", cat: "bottoms", age: 18, stock: 12, kg: 0.35,
    name: "بنطلون واسع أسود بنقشة هندسية", price: 950,
    photos: [["1789110520755-058df30bf9cb", [0.5, 0.5]], ["1789110520755-058df30bf9cb", [0.5, 0.4], 2.2]],
    colors: ["أسود"], sizes: W,
    attributes: details({ fabric: "فسكوز", fit: "واسعة بوسط أستك", length: "طويل" }),
    description: "بنطلون أسود واسع بنقشة هندسية بيضا رفيعة. شيك ومريح في نفس الوقت.",
  },
  {
    slug: "rose-drawstring-pants", cat: "bottoms", age: 11, stock: 20, kg: 0.3,
    name: "بنطلون كتان وردي برباط", price: 850,
    photos: [["1789111161026-1763989e210c", [0.5, 0.5]], ["1789111161026-1763989e210c", [0.5, 0.3], 2.2]],
    colors: ["وردي", "بيج", "منت"], sizes: W,
    attributes: details({ fabric: "كتان وقطن", fit: "مستقيمة برباط", length: "كاحل" }),
    description: "بنطلون كتان بلون وردي هادي ورباط على الوسط وجيوب جنب. للمشاوير والسفر.",
  },
  {
    slug: "tie-waist-denim", cat: "bottoms", age: 22, stock: 16, kg: 0.5,
    name: "بنطلون جينز بربطة وسط", price: 1150,
    photos: [["1789110854236-8de32351d62a", [0.5, 0.5]], ["1789110854236-8de32351d62a", [0.5, 0.3], 2.2]],
    colors: ["أزرق غامق", "لبني"], sizes: W,
    attributes: details({ fabric: "دنيم قطن خفيف", fit: "مستقيمة بربطة", length: "طويل", care: "غسيل على ٣٠ درجة بالمقلوب مع الألوان الغامقة" }),
    description: "جينز خفيف بوسط عالي وربطة من نفس القماش. مريح زي البنطلون الكتان وشكله جينز.",
  },
  {
    slug: "pinstripe-wide-trousers", cat: "bottoms", age: 13, stock: 10, kg: 0.35,
    name: "بنطلون أبيض مقلّم بوسط عالي", price: 990, compareAt: 1250,
    photos: [["1789110854083-e4752bded644", [0.5, 0.5]], ["1789110854083-e4752bded644", [0.5, 0.3], 2.2]],
    colors: ["أبيض"], sizes: W,
    attributes: details({ fabric: "قطن وفسكوز", fit: "واسعة بوسط عالي", length: "طويل" }),
    description: "بنطلون أبيض بخطوط سودا رفيعة بيطوّل الرجل، وسطه عالي وواسع لتحت.",
  },
  {
    slug: "mustard-linen-pants", cat: "bottoms", age: 12, stock: 2, kg: 0.3,
    name: "بنطلون كتان مستردة", price: 850, compareAt: 1050,
    photos: [["1789110520143-9f54f069b43f", [0.5, 0.5]], ["1789110520143-9f54f069b43f", [0.5, 0.3], 2.2]],
    colors: ["مستردة"], sizes: W,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "مستقيمة برباط", length: "كاحل" }),
    description: "بنطلون كتان بلون مستردة دافي ورباط على الوسط. مع تيشيرت أبيض وخلاص.",
  },
  {
    slug: "mint-cropped-pants", cat: "bottoms", age: 52, stock: 14, kg: 0.3,
    name: "بنطلون منت قصير برباط", price: 790,
    photos: [["1789110520410-4fce7246f844", [0.5, 0.5]], ["1789110520410-4fce7246f844", [0.5, 0.3], 2.2]],
    colors: ["منت", "وردي"], sizes: W,
    attributes: details({ fabric: "كتان وقطن", fit: "مستقيمة", length: "فوق الكاحل" }),
    description: "بنطلون قصير شوية بلون منت فاتح ورباط على الوسط. صيفي وخفيف.",
  },
  {
    slug: "blue-floral-skirt", cat: "bottoms", age: 9, stock: 13, kg: 0.3,
    name: "جيبة ميدي مشجّرة أزرق", price: 890,
    photos: [["1789110854735-67c4e4737aa2", [0.5, 0.45]], ["1789110854735-67c4e4737aa2", [0.5, 0.45], 2.2]],
    colors: ["أزرق", "أوف وايت"], sizes: W,
    attributes: details({ fabric: "فسكوز", fit: "واسعة بوسط أستك", length: "ميدي" }),
    description: "جيبة ميدي واسعة بورد أزرق على أرضية بيضا وحرف مطبوع على الديل.",
  },
  {
    slug: "polka-dot-skirt", cat: "bottoms", age: 14, stock: 11, kg: 0.3,
    name: "جيبة ميدي منقّطة بفتحة", price: 850,
    photos: [["1789110520324-9e4d30ad899b", [0.5, 0.45]], ["1789110519584-ce21260be4e6", [0.5, 0.45]]],
    colors: ["نبيتي"], sizes: W,
    attributes: details({ fabric: "فسكوز", fit: "مستقيمة بأزرار", length: "ميدي" }),
    description: "جيبة ميدي بنقط صغيرة بيضا وأزرار لتحت بتتفتح فتحة خفيفة. مع تيشيرت أبيض وكوتشي.",
  },

  // ── Outerwear ──
  {
    slug: "white-trench", cat: "outer", featured: true, age: 5, stock: 8, kg: 0.9,
    name: "بالطو ترينش أبيض", price: 2450,
    photos: [["1773955130654-88b0f92118d2", [0.5, 0.4]], ["1773955130654-88b0f92118d2", [0.5, 0.45], 2]],
    colors: ["أبيض", "بيج"], sizes: W,
    attributes: details({ fabric: "قطن جبردين", fit: "واسعة بحزام", length: "فوق الركبة", care: "تنظيف جاف أو غسيل يدوي بارد" }),
    description: "ترينش كلاسيكي بصفين زراير وحزام، بيقفل مع أي لبس من الخريف لأول الصيف.",
  },
  {
    slug: "black-belted-trench", cat: "outer", featured: true, age: 44, stock: 6, kg: 0.9,
    name: "بالطو أسود بحزام", price: 2650, compareAt: 2990,
    photos: [["1760551937537-a29dbbfab30b", [0.5, 0.45]], ["1760551937537-a29dbbfab30b", [0.5, 0.55], 2]],
    colors: ["أسود"], sizes: W,
    attributes: details({ fabric: "قطن جبردين", fit: "مستقيمة بحزام", length: "طويل", care: "تنظيف جاف" }),
    description: "بالطو أسود طويل بياقة عريضة وحزام، قطعة بتعيش معاك سنين.",
  },
  {
    slug: "cream-knit-cardigan", cat: "outer", age: 16, stock: 12, kg: 0.6,
    name: "كارديجان تريكو كريمي", price: 1350,
    photos: [["1629580626780-7fe7fb0523e9", [0.5, 0.45]], ["1629580626780-7fe7fb0523e9", [0.5, 0.55], 2]],
    colors: ["كريمي", "رمادي"], sizes: W,
    attributes: details({ fabric: "أكريليك وصوف", fit: "واسعة", care: "غسيل يدوي بارد، ينشر مفرود" }),
    description: "كارديجان تريكو تقيل ونسج بارز، دافي ومريح فوق القمصان والفساتين.",
  },

  // ── Men ──
  {
    slug: "men-sky-linen-shirt", cat: "men", featured: true, age: 2, stock: 22, kg: 0.3,
    name: "قميص كتان رجالي لبني", price: 1150,
    photos: [["1792007195189-680db6f5b06a", [0.5, 0.35]], ["1792007195216-c4b6e8bd8d3d", [0.5, 0.35]]],
    colors: ["لبني", "أبيض", "بيج"], sizes: M,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "مريحة (Regular)" }),
    description: "قميص كتان رجالي بأكمام طويلة بتتطوي، خفيف ويتنفّس في الحر. مع بنطلون رمادي أو بيج.",
  },
  {
    slug: "men-striped-shirt", cat: "men", age: 19, stock: 15, kg: 0.3,
    name: "قميص رجالي مقلّم", price: 1050,
    photos: [["1791631064348-0337580f80d1", [0.5, 0.35]], ["1791631064425-0e7e04aa9a95", [0.5, 0.4]]],
    colors: ["بني", "أحمر"], sizes: M,
    attributes: details({ fabric: "قطن ١٠٠٪", fit: "مريحة (Regular)" }),
    description: "قميص قطن بخطوط طولية وجيب على الصدر، للشغل والخروج.",
  },
  {
    slug: "men-short-sleeve-linen", cat: "men", age: 27, stock: 18, kg: 0.25,
    name: "قميص كتان رجالي نص كم", price: 890,
    photos: [["1713881587420-113c1c43e28a", [0.5, 0.45]], ["1713881676551-b16f22ce4719", [0.5, 0.45]]],
    colors: ["أبيض", "بيج"], sizes: M,
    attributes: details({ fabric: "كتان ١٠٠٪", fit: "واسعة" }),
    description: "قميص كتان نص كم بياقة ماو من غير كولة، للصيف والبحر.",
  },
  {
    slug: "men-beige-trousers", cat: "men", age: 39, stock: 16, kg: 0.45,
    name: "بنطلون رجالي بيج بكسرة", price: 1250,
    photos: [["1744535814652-9cd3a3dea348", [0.5, 0.55]], ["1744535814652-9cd3a3dea348", [0.5, 0.7], 2]],
    colors: ["بيج", "رمادي"], sizes: M,
    attributes: details({ fabric: "قطن وكتان", fit: "واسعة بكسرة", length: "طويل" }),
    description: "بنطلون واسع بكسرة من قدام ووسط مظبوط، بيتلبس مع قميص أو تيشيرت.",
  },
  {
    slug: "men-denim-jacket", cat: "men", age: 62, stock: 7, kg: 0.9,
    name: "جاكت جينز رجالي", price: 1650, compareAt: 1950,
    photos: [["1527016021513-b09758b777bd", [0.45, 0.5]], ["1527016021513-b09758b777bd", [0.3, 0.45], 1.8]],
    colors: ["أزرق"], sizes: M,
    attributes: details({ fabric: "دنيم قطن ١٠٠٪", fit: "مريحة (Regular)", care: "غسيل على ٣٠ درجة بالمقلوب مع الألوان الغامقة" }),
    description: "جاكت جينز كلاسيكي بجيبين على الصدر، بيعيش معاك وبيحلى مع الوقت.",
  },
];

/** Campaign banners: [unsplash id, focal point] for the wide and phone crops. */
export const BANNERS = [
  {
    title: "كوليكشن الصيف",
    subtitle: "كتان خفيف وألوان هادية لأيام طويلة. قطع مريحة بتتلبس بأكتر من طريقة.",
    cta: "تسوّق الفساتين",
    wide: ["1713109602723-742d185b0f36", [0.5, 0.45]],
    tall: ["1713109602723-742d185b0f36", [0.5, 0.45]],
    link: { category: "dresses" },
  },
  {
    title: "فساتين لكل مشوار",
    subtitle: "من البحر للعزومة: فساتين خفيفة بتتحرك معاكي.",
    cta: "شوفي الكوليكشن",
    wide: ["1496747611176-843222e1e57c", [0.5, 0.5]],
    tall: ["1496747611176-843222e1e57c", [0.45, 0.5]],
    link: { category: "dresses" },
  },
  {
    title: "طبقات خفيفة للموسم",
    subtitle: "بالطوهات وكارديجان فوق قطع الصيف.",
    cta: "تسوّق الجواكت",
    wide: ["1792873494576-83ddde24df72", [0.5, 0.45]],
    tall: ["1792873494576-83ddde24df72", [0.5, 0.45]],
    link: { category: "outer" },
  },
];

export const STORE_PHOTOS = {
  /** Campaign halves (Collections section). */
  collectionWomen: ["1764298493197-a1c1cce57800", [0.5, 0.45]],
  collectionMen: ["1792007195216-c4b6e8bd8d3d", [0.5, 0.4]],
  /** The custom banner (heroBanner) — the denim jacket's own photo. */
  heroBanner: ["1527016021513-b09758b777bd", [0.5, 0.45]],
  /** The story's arched photo. */
  about: ["1784048089795-0bf17c9d8913", [0.5, 0.4]],
};

/** [product slug, name, rating, title, text] */
export const REVIEWS = [
  ["rope-belt-linen-dress", "منة الله", 5, "خامة حلوة جدًا", "الكتان تقيل ومش شفاف، والمقاس M جه مظبوط على طولي ١٦٣. الحزام شكله حلو أوي."],
  ["rope-belt-linen-dress", "سارة محمود", 5, "أحلى فستان صيفي", "لبسته في الساحل وكل الناس سألتني جايباه منين. خفيف ومريح جدًا."],
  ["rope-belt-linen-dress", "نورهان", 4, null, "حلو جدًا بس اتكرمش بسرعة شوية، طبيعي في الكتان."],
  ["terracotta-shirt-dress", "ياسمين أشرف", 5, "اللون تحفة", "اللون في الحقيقة أحلى من الصور، والربطة بتظبط الوسط حلو."],
  ["terracotta-shirt-dress", "هبة", 5, null, "أخدت S على وزن ٥٤ وجه مظبوط. التوصيل كان يومين."],
  ["relaxed-linen-shirt", "مريم خالد", 5, "قطعة أساسية", "بلبسه على كل حاجة، مع جينز ومع بنطلون كتان. أخدت منه لونين."],
  ["relaxed-linen-shirt", "دينا", 4, null, "واسع زي ما مكتوب، لو بتحبي القَصّة القريبة خدي مقاس أصغر."],
  ["sky-linen-shirt", "آية مصطفى", 5, "محتشم ومريح", "الطول مناسب جدًا والأكمام بتتطوي بزرار، حلو مع الطرحة البيج."],
  ["rose-satin-shirt", "رنا", 5, null, "اللمعة خفيفة وشيك، لبسته في شغل ومع جيبة في فرح."],
  ["boxy-white-tee", "كريم", 5, "تقيل ومش بيكش", "غسلته كذا مرة ولسه زي ما هو. هاخد منه أسود."],
  ["palm-print-trousers", "إيمان", 5, "مريح جدًا", "الوسط أستك ومريح، والطبعة ملفتة من غير ما تبقى زيادة."],
  ["tie-waist-denim", "ندى سامي", 4, null, "الجينز خفيف ومريح، كان نفسي يبقى أطول شوية بس حلو."],
  ["white-trench", "شيماء", 5, "شيك جدًا", "القماش كويس والخياطة نضيفة. المقاس L مظبوط على وزن ٧٠."],
  ["men-sky-linen-shirt", "أحمد عادل", 5, "أحسن قميص كتان", "خفيف في الحر جدًا واللون هادي. أخدت XL على طول ١٨٠ ووزن ٨٥."],
  ["men-sky-linen-shirt", "محمد حسن", 5, null, "التغليف حلو والقماش أحسن من محلات كتير."],
  ["men-striped-shirt", "عمر", 4, null, "قميص حلو والقَصّة مظبوطة، الخطوط شكلها أحلى في الحقيقة."],
  ["men-beige-trousers", "يوسف", 5, "قَصّة حلوة", "الكسرة بتخليه شيك، ومريح في القعدة."],
  ["men-denim-jacket", "مصطفى", 5, null, "جينز تقيل ومحترم، المقاس L مظبوط."],
];
