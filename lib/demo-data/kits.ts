// Sample catalogs offered during onboarding, one per business type picked at
// registration. Plain data (no DB) so the onboarding page can preview a kit
// before the merchant chooses it.
//
// A kit is a whole store, not a product list: categories with their photos,
// banners, products with galleries, sizes and colors, and a few reviews — so
// the merchant's store looks real the minute onboarding ends. Kits with a
// media file (./media/<kit>.json, built by scripts/demo-kits) use real photos
// shot in one studio series per kit; the rest still point at Unsplash.

import FASHION_MEDIA from "./media/fashion.json";

const img = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&q=75`;

/** Every sample-catalog photo we host lives here (scripts/demo-kits/build.mjs). */
export const DEMO_MEDIA_MARK = "/casho/uploads/demo-kit/";

export type DemoReview = {
  name: string;
  rating: number;
  content: string;
  daysAgo: number;
};

export type DemoProduct = {
  name: string;
  /** EGP. */
  price: number;
  compareAt?: number;
  stock: number;
  /** Index into the kit's categories. */
  category: number;
  description: string;
  /** The card photo. */
  image: string;
  /** The product page gallery, `image` first. Defaults to `[image]`. */
  images?: string[];
  sizes?: string[];
  colors?: string[];
  digital?: boolean;
  /** Shown in "featured" sections. Kits without any get their first two. */
  featured?: boolean;
  reviews?: DemoReview[];
};

export type DemoCategory = { name: string; image?: string };

export type DemoBanner = {
  title: string;
  subtitle?: string;
  cta?: string;
  /** Computer (2:1). */
  image: string;
  /** Phone (3:4). */
  mobileImage?: string;
  /** Index into the kit's categories the banner opens; all products when absent. */
  category?: number;
};

export type DemoKit = {
  id: string;
  categories: DemoCategory[];
  products: DemoProduct[];
  banners?: DemoBanner[];
};

/** A small square of a kit photo, for previews (Cloudinary or Unsplash). */
export function demoThumb(url: string, size = 240) {
  return url.includes(DEMO_MEDIA_MARK)
    ? url.replace("/image/upload/f_auto,q_auto/", `/image/upload/f_auto,q_auto,c_fill,w_${size},h_${size}/`)
    : url.replace("w=800", `w=${size}`);
}

const cats = (...names: string[]): DemoCategory[] => names.map((name) => ({ name }));

type FashionPhoto = keyof typeof FASHION_MEDIA;
const fashion = (key: FashionPhoto) => FASHION_MEDIA[key];
/** Card photo + gallery from the fashion media keys, in order. */
const shots = (...keys: FashionPhoto[]) => ({ image: fashion(keys[0]), images: keys.map(fashion) });

const MEN_SIZES = ["M", "L", "XL", "XXL"];
const WOMEN_SIZES = ["S", "M", "L", "XL"];
const SHOE_SIZES = ["40", "41", "42", "43", "44", "45"];

// Burst studio series: hoodies on a pale wall, basics and bags on white brick,
// womenswear and scarves on a grey backdrop. Prices are what Egyptian local
// brands charge (Dec 2026). The first four are the onboarding preview; the
// first six are the sample orders.
const FASHION: DemoKit = {
  id: "fashion",
  categories: [
    { name: "رجالي", image: fashion("cat-men") },
    { name: "حريمي", image: fashion("cat-women") },
    { name: "شنط", image: fashion("cat-bags") },
    { name: "إكسسوارات", image: fashion("cat-accessories") },
  ],
  banners: [
    { title: "كولكشن الشتا وصل", subtitle: "هوديز وأطقم قطن تقيلة، بمقاسات لحد XXL", cta: "تسوّق الرجالي", image: fashion("banner-winter"), mobileImage: fashion("banner-winter-tall"), category: 0 },
    { title: "فساتين السهرة", subtitle: "موديلات جديدة لكل المناسبات، بقماش مش بيشف ومبطّن", cta: "شوفي الفساتين", image: fashion("banner-dresses"), mobileImage: fashion("banner-dresses-tall"), category: 1 },
    { title: "شنط لكل يوم", subtitle: "كروس وتوت وشنط ضهر، وخصومات على موديلات مختارة", cta: "تسوّقي الشنط", image: fashion("banner-bags"), mobileImage: fashion("banner-bags-tall"), category: 2 },
  ],
  products: [
    {
      name: "طقم هودي وسويت بانتس رمادي", price: 2250, compareAt: 2700, stock: 18, category: 0, featured: true,
      ...shots("hoodie-set-1", "hoodie-set-2", "hoodie-set-3", "hoodie-set-4"), sizes: MEN_SIZES, colors: ["رمادي ميلانج"],
      description: "طقم قطن ميلتون تقيل ٣٢٠ جرام، مبطّن من جوه وناعم على الجلد. الهودي أوفر سايز بكابيشون مزدوج وجيب كانجارو، والبنطلون بأستيك ورباط وجيبين جانب.\n\nالموديل طوله ١٨٣ سم ولابس مقاس L.\n\nالغسيل: على ٣٠ درجة والطقم مقلوب، ومن غير مجفف عشان يحافظ على مقاسه.",
      reviews: [
        { name: "محمود سامي", rating: 5, content: "الخامة تقيلة ومريحة جدًا، والمقاس مظبوط زي الجدول. لبست L وأنا ٨٢ كيلو.", daysAgo: 6 },
        { name: "عمر حسين", rating: 5, content: "وصل تاني يوم، والطقم شكله أحلى من الصور.", daysAgo: 3 },
        { name: "كريم عادل", rating: 4, content: "حلو جدًا، بس البنطلون كان طويل شوية عليا وقصّرته عند الترزي.", daysAgo: 9 },
      ],
    },
    {
      name: "فستان سواريه بكتف واحد", price: 2350, compareAt: 2900, stock: 7, category: 1, featured: true,
      ...shots("dress-red-1", "dress-red-2", "dress-red-3"), sizes: ["S", "M", "L"], colors: ["أحمر"],
      description: "فستان ميدي ضيّق بكشكشة على كتف واحد، من قماش كريب سميك مش بيشف، وفيه ستريتش خفيف مريح في الحركة. مبطّن بالكامل وبسوستة مخفية من ورا.\n\nالموديل طولها ١٦٨ سم ولابسة مقاس S.\n\nتنظيف جاف، أو غسيل إيد بمية باردة.",
      reviews: [
        { name: "منة الله أحمد", rating: 5, content: "لبسته في فرح أختي وكله سألني جايباه منين. القماش تقيل ومش بيشف.", daysAgo: 5 },
        { name: "ياسمين فؤاد", rating: 5, content: "المقاس مظبوط والتغليف شيك جدًا.", daysAgo: 11 },
      ],
    },
    {
      name: "شنطة كروس بسلسلة دهبي", price: 950, compareAt: 1150, stock: 14, category: 2, featured: true,
      ...shots("bag-chain-1", "bag-chain-2", "bag-chain-3"), colors: ["أحمر"],
      description: "شنطة صغيرة بجلد صناعي محبّب وقفل معدن دهبي، وسلسلة طويلة تتلبس كروس أو على الكتف. من جوه فيها جيب للكروت ومكان للموبايل.\n\nالمقاس: ٢٠ × ١٥ × ٧ سم.",
      reviews: [
        { name: "نورهان علي", rating: 5, content: "صغيرة وعملية، والموبايل بيدخل فيها. اللون أحمر صريح زي الصورة بالظبط.", daysAgo: 4 },
        { name: "سلمى خالد", rating: 4, content: "حلوة جدًا، كنت أتمنى السلسلة تبقى أطول شوية.", daysAgo: 8 },
      ],
    },
    {
      name: "هودي أوفر سايز بيج", price: 1350, compareAt: 1600, stock: 22, category: 0, featured: true,
      ...shots("hoodie-beige-1", "hoodie-beige-2", "hoodie-beige-3", "hoodie-beige-4"), sizes: MEN_SIZES, colors: ["بيج"],
      description: "هودي قطن ميلتون بلون بيج هادي، قصة أوفر سايز وكتف واقع. الكابيشون بطانة مزدوجة والأساور ريب بتمسك على الإيد.\n\nالموديل طوله ١٨٥ سم ولابس مقاس XL.\n\nبيتلبس مع السويت بانتس الرمادي أو أي جينز.",
      reviews: [{ name: "يوسف حسن", rating: 5, content: "اللون البيج حلو جدًا وبيمشي مع أي حاجة.", daysAgo: 7 }],
    },
    {
      name: "تيشيرت قطن بيزك", price: 450, compareAt: 550, stock: 60, category: 0,
      ...shots("tee-navy", "tee-blue", "tee-green", "tee-charcoal", "tee-purple", "tee-red", "tee-teal"),
      sizes: ["S", "M", "L", "XL", "XXL"], colors: ["أزرق ميلانج", "أزرق", "أخضر", "زيتي", "موف", "أحمر", "تركواز"],
      description: "قطن مصري ١٠٠٪ وزن ١٨٠ جرام، رقبة مدوّرة وخياطة مزدوجة على الأطراف. القماش اتغسل قبل الخياطة، فمش بيكش.\n\nمقاسه مظبوط على المقاس العادي، ولو بتحب الواسع خد مقاس أكبر.",
      reviews: [
        { name: "أحمد محمود", rating: 5, content: "جبت ٣ ألوان، القطن ممتاز ومكشّش خالص بعد الغسيل.", daysAgo: 10 },
        { name: "مصطفى رضا", rating: 4, content: "حلو، بس مقاسه مظبوط. لو بتحب الواسع خد نمرة أكبر.", daysAgo: 2 },
      ],
    },
    {
      name: "كوتشي سنيكرز أسود", price: 1950, stock: 9, category: 0, featured: true,
      ...shots("sneaker-black-1", "sneaker-black-2"), sizes: SHOE_SIZES, colors: ["أسود"],
      description: "سنيكرز بوت قصير بوش شبك بيهوّي وجلد صناعي على الكعب، ونعل EVA خفيف بيمتص الصدمات. لسانه مبطّن وبيتقفل برباط.\n\nالمقاسات مظبوطة، ولو رجلك عريضة خد نمرة أكبر.",
      reviews: [{ name: "زياد طارق", rating: 5, content: "خفيف جدًا ومريح، بلبسه في الشغل والجيم.", daysAgo: 6 }],
    },
    {
      name: "هودي قطن كحلي", price: 1250, stock: 4, category: 0,
      ...shots("hoodie-navy-1", "hoodie-navy-2", "hoodie-navy-3"), sizes: ["M", "L", "XL"], colors: ["كحلي"],
      description: "هودي كحلي كلاسيك برباط أبيض وجيب كانجارو، قطن فليس مبطّن للشتا. قصته عادية، مش أوفر سايز.\n\nالموديل طوله ١٨٠ سم ولابس مقاس M.",
    },
    {
      name: "قميص أبيض بتطريز ورد", price: 1150, stock: 11, category: 1, featured: true,
      ...shots("shirt-rose-1", "shirt-rose-2"), sizes: WOMEN_SIZES, colors: ["أبيض"],
      description: "قميص بوبلين قطن أبيض، كمامه مطرّزة ورد أحمر وأساوره بزرار. قصة مستقيمة، يتلبس جوه البنطلون أو برّه.\n\nالموديل لابسة مقاس S.",
      reviews: [{ name: "هبة مصطفى", rating: 5, content: "التطريز على الكمام تحفة، والقميص مقاسه مظبوط.", daysAgo: 12 }],
    },
    {
      name: "قميص قطن لبني", price: 950, stock: 16, category: 1,
      ...shots("shirt-blue-1", "shirt-blue-2", "shirt-blue-3"), sizes: WOMEN_SIZES, colors: ["لبني"],
      description: "قميص قطن أكسفورد لبني بجيب على الصدر وكشكشة رقيقة على الضهر. الخامة بتتنفس، ومناسب للشغل والخروج.\n\nقصته واسعة شوية، ولو بتحبيه مظبوط خدي مقاس أصغر.",
    },
    {
      name: "بلوزة دانتيل سودا", price: 850, compareAt: 1000, stock: 13, category: 1,
      ...shots("lace-black-1", "lace-black-2"), sizes: WOMEN_SIZES, colors: ["أسود"],
      description: "بلوزة بصدر وكمام دانتيل وجسم قطن مبطّن، فمش بتشف. كم قصير ورقبة مدوّرة.\n\nتتلبس على جيبة أو بنطلون قماش.",
    },
    {
      name: "بلوزة دانتيل بيضا", price: 850, stock: 10, category: 1,
      ...shots("lace-white-1", "lace-white-2", "lace-white-3"), sizes: WOMEN_SIZES, colors: ["أبيض"],
      description: "نفس قصة الدانتيل السودا باللون الأبيض: دانتيل على الصدر والكمام وجسم قطن ناعم. مناسبة للصيف والمناسبات الصباحية.",
    },
    {
      name: "تيشيرت رينجر بجيب", price: 550, stock: 25, category: 1,
      ...shots("ringer-1", "ringer-2"), sizes: WOMEN_SIZES, colors: ["أحمر"],
      description: "تيشيرت أحمر برقبة بيضا وأطراف كمام ملوّنة وجيب صغير على الصدر. قطن ١٠٠٪ وقصة مريحة.",
    },
    {
      name: "شنطة يد جلد كبيرة", price: 1450, compareAt: 1750, stock: 6, category: 2, featured: true,
      ...shots("bag-tote-1", "bag-tote-2"), colors: ["أسود"],
      description: "شنطة يد واسعة بجلد صناعي ناعم، بإيدين وحزام كتف بيتشال. من جوه فيها ٣ جيوب منهم جيب بسوستة، وبتشيل لابتوب ١٣ بوصة.\n\nالمقاس: ٣٨ × ٢٨ × ١٢ سم.",
      reviews: [{ name: "سارة إبراهيم", rating: 5, content: "واسعة جدًا وبتشيل اللابتوب، والجلد شكله غالي.", daysAgo: 9 }],
    },
    {
      name: "شنطة ظرف كاميل", price: 1150, stock: 8, category: 2,
      ...shots("bag-envelope-1", "bag-envelope-2"), colors: ["كاميل"],
      description: "شنطة على شكل ظرف بلون كاميل دافي، تتلبس كروس بالحزام أو تتمسك كلاتش. مقفولة بمغناطيس مخفي.\n\nالمقاس: ٢٨ × ١٨ × ٥ سم.",
    },
    {
      name: "شنطة نص دايرة بشرّابة", price: 890, stock: 12, category: 2,
      ...shots("bag-saddle-1", "bag-saddle-2"), colors: ["بينك"],
      description: "شنطة كروس صغيرة بقصة نص دايرة وشرّابة، جلد صناعي شمواه بلون بينك فاتح. طول الحزام بيتظبط.\n\nالمقاس: ٢٠ × ١٧ × ٧ سم.",
    },
    {
      name: "شنطة ضهر جلد", price: 1250, compareAt: 1500, stock: 15, category: 2,
      ...shots("backpack-1", "backpack-2", "backpack-3"), colors: ["أسود"],
      description: "شنطة ضهر جلد صناعي محبّب بجيب أمامي بسوستة وجيبين جانب. ضهرها مبطّن وحمّالاتها بتتظبط، وبتشيل تابلت ١١ بوصة.\n\nالمقاس: ٣٢ × ٢٨ × ١٢ سم.",
    },
    {
      name: "شنطة ضهر بقفل دهبي", price: 1350, stock: 3, category: 2,
      ...shots("backpack-flap-1", "backpack-flap-2", "backpack-flap-3"), colors: ["أسود"],
      description: "شنطة ضهر صغيرة بغطا وقفل مغناطيس وسوستتين جانب بتفاصيل دهبي. تتلبس على الضهر أو تتمسك من الإيد.\n\nالمقاس: ٢٦ × ٢٤ × ١١ سم.",
    },
    {
      name: "إيشارب ستان مطبوع طيور", price: 450, stock: 30, category: 3,
      ...shots("scarf-bird-1", "scarf-bird-2"),
      description: "إيشارب ستان مربع ٧٠ × ٧٠ سم بطبعة طيور استوائية وحواف مخيطة بالإيد. يتربط على الرقبة أو الشنطة أو الشعر.",
    },
    {
      name: "إيشارب ستان مقلّم", price: 450, stock: 24, category: 3,
      ...shots("scarf-stripe-1", "scarf-stripe-2"),
      description: "إيشارب ستان ٧٠ × ٧٠ سم بخطوط كحلي ومستردة ونقط. خامته لامعة وناعمة، ومش بتتكرمش.",
    },
    {
      name: "شال كاروه بأطراف", price: 550, compareAt: 650, stock: 20, category: 3,
      ...shots("shawl-1", "shawl-2"), colors: ["رمادي × بينك", "أصفر × رمادي"],
      description: "شال كبير ١٣٠ × ١٣٠ سم من أكريليك ناعم زي الصوف، بأطراف مقصوصة. يتلف على الرقبة أو يتلبس على الكتاف.",
    },
    {
      name: "كاب قطن مستردة", price: 350, stock: 35, category: 3,
      ...shots("cap-1"),
      description: "كاب قطن كانفاس بلون مستردة وبادج جلد على الجنب، وضهره بقفل معدن بيتظبط على أي مقاس راس.",
    },
    {
      name: "كوتشي شبك بنعل أبيض", price: 1650, compareAt: 1900, stock: 12, category: 0,
      ...shots("sneaker-sole-1"), sizes: SHOE_SIZES, colors: ["أسود × أبيض"],
      description: "كوتشي شبك أسود خفيف بنعل أبيض مرن ورباط مقلّم. مريح للمشي الطويل والجيم.",
    },
  ],
};

const ACCESSORIES: DemoKit = {
  id: "accessories",
  categories: cats("مجوهرات", "إكسسوارات"),
  products: [
    { name: "خاتم فضة بفص زركون", price: 890, compareAt: 1100, stock: 15, category: 0, description: "فضة ٩٢٥ مدموغة، بييجي في علبة هدية.", image: img("1605100804763-247f67b3557e"), sizes: ["16", "17", "18"] },
    { name: "سلسلة بحجر كريستال", price: 650, stock: 20, category: 0, description: "سلسلة ستانلس مطلية دهب، مش بتسوّد.", image: img("1599643478518-a784e5dc4c8f") },
    { name: "ساعة كلاسيك", price: 1350, compareAt: 1700, stock: 10, category: 1, description: "ساعة بإطار معدن وأستيك جلد، ضد المية.", image: img("1523275335684-37898b6baf30") },
    { name: "شنطة يد جلد", price: 1150, stock: 3, category: 1, description: "جلد طبيعي بخياطة يدوي، فيها جيب داخلي بسوستة.", image: img("1548036328-c9fa89d128fa"), colors: ["بني", "أسود"] },
    { name: "نظارة شمس", price: 450, compareAt: 600, stock: 35, category: 1, description: "عدسات بولارايزد بحماية UV400.", image: img("1572635196237-14b3f281503f") },
  ],
};

const ELECTRONICS: DemoKit = {
  id: "electronics",
  categories: cats("صوتيات", "إكسسوارات موبايل"),
  products: [
    { name: "سماعة هيدفون لاسلكي", price: 1850, compareAt: 2300, stock: 14, category: 0, description: "بلوتوث 5.3، بطارية ٤٠ ساعة وعزل ضوضاء.", image: img("1505740420928-5e560c06d30e") },
    { name: "إيربودز بعلبة شحن", price: 950, stock: 30, category: 0, description: "صوت ستيريو وتحكم باللمس، مقاومة للعرق.", image: img("1590658268037-6bf12165a8df") },
    { name: "سبيكر بلوتوث محمول", price: 1250, compareAt: 1500, stock: 8, category: 0, description: "صوت عالي وبيز قوي، ضد المية IPX7.", image: img("1608043152269-423dbba4e7e1") },
    { name: "ساعة سمارت", price: 1650, stock: 4, category: 1, description: "بتقيس النبض والنوم والخطوات، وبتعرض إشعارات الموبايل.", image: img("1546868871-7041f2a55e12"), colors: ["أسود"] },
    { name: "كيبورد لاسلكي", price: 750, stock: 22, category: 1, description: "كيبورد رفيع بيشحن، عربي وإنجليزي.", image: img("1587829741301-dc798b83add3") },
    { name: "جراب موبايل كربون", price: 250, compareAt: 350, stock: 50, category: 1, description: "رفيع ومقاوم للخدوش والوقعات.", image: img("1601593346740-925612772716") },
  ],
};

const FOOD: DemoKit = {
  id: "food",
  categories: cats("بن ومشروبات", "حلويات ومخبوزات"),
  products: [
    { name: "بن محوّج ٢٥٠ جم", price: 220, stock: 40, category: 0, description: "تحميص وسط وطحن طازة على طلبك.", image: img("1559056199-641a0ac8b55e"), sizes: ["سادة", "محوّج"] },
    { name: "زيت زيتون بكر ١ لتر", price: 480, compareAt: 550, stock: 25, category: 0, description: "عصرة أولى على البارد من سيوة.", image: img("1474979266404-7eaacbcd87c5") },
    { name: "شاي ليمون مثلّج", price: 85, stock: 60, category: 0, description: "بيتعمل بالطلب، من غير مواد حافظة.", image: img("1556679343-c7306c1976bc") },
    { name: "علبة شوكولاتة هاند ميد", price: 390, compareAt: 450, stock: 5, category: 1, description: "شوكولاتة بلجيكي بالمكسرات، ١٢ قطعة.", image: img("1606312619070-d48b4c652a52") },
  ],
};

const BEAUTY: DemoKit = {
  id: "beauty",
  categories: cats("عناية بالبشرة", "عناية بالشعر"),
  products: [
    { name: "غسول وش للبشرة الدهنية", price: 320, compareAt: 400, stock: 35, category: 0, description: "بينضّف من غير ما ينشّف البشرة، مناسب للاستخدام اليومي.", image: img("1620916566398-39f1143ab7be") },
    { name: "سيروم فيتامين سي", price: 550, stock: 4, category: 0, description: "بيوحّد لون البشرة وبيدّي نضارة من أول أسبوع.", image: img("1612817288484-6f916006741a") },
    { name: "صابون طبيعي هاند ميد", price: 120, stock: 80, category: 0, description: "زيت زيتون ولافندر، من غير كيماويات.", image: img("1600857544200-b2f666a9a2ec"), sizes: ["لافندر", "عسل", "فحم"] },
    { name: "ماسك ترميم الشعر", price: 420, compareAt: 500, stock: 20, category: 1, description: "بالكيراتين وزبدة الشيا للشعر المصبوغ والمتقصف.", image: img("1608248543803-ba4f8c70ae0b") },
  ],
};

const HOME: DemoKit = {
  id: "home",
  categories: cats("ديكور", "إضاءة"),
  products: [
    { name: "شمعة معطّرة", price: 280, compareAt: 350, stock: 40, category: 0, description: "شمع صويا طبيعي، بتولّع ٤٠ ساعة.", image: img("1602874801007-bd458bb1b8b6"), sizes: ["فانيليا", "عود", "لافندر"] },
    { name: "زرعة صبار بالقصرية", price: 190, stock: 25, category: 0, description: "مش محتاجة رعاية، بتتسقي مرة كل أسبوعين.", image: img("1485955900006-10f4d324d411") },
    { name: "مج سيراميك", price: 160, stock: 60, category: 0, description: "سيراميك مطفي، ينفع في الميكروويف وغسالة الأطباق.", image: img("1514228742587-6b1558fcca3d") },
    { name: "مخدة فايبر فندقي", price: 350, stock: 30, category: 0, description: "فايبر سيليكون ٥٠×٧٠، ما بتفطسش.", image: img("1584100936595-c0654b55a2e2") },
    { name: "أباجورة أرضي", price: 1450, compareAt: 1750, stock: 3, category: 1, description: "ستاند معدن برأس متحركة، لمبة E27.", image: img("1507473885765-e6ed057f782c") },
  ],
};

const SPORTS: DemoKit = {
  id: "sports",
  categories: cats("معدات", "إكسسوارات"),
  products: [
    { name: "مات يوجا ٨ مم", price: 450, compareAt: 550, stock: 30, category: 0, description: "مانع للانزلاق وسهل يتلف، معاه حزام.", image: img("1601925260368-ae2f83cf8b7f"), colors: ["أخضر", "موف", "أسود"] },
    { name: "طقم دمبل وأستيك مقاومة", price: 950, stock: 4, category: 0, description: "دمبلين ٣ كيلو + أستيك مقاومة بمقابض.", image: img("1584735935682-2f2b69dff9d2") },
    { name: "زمزمية حافظة للحرارة", price: 320, stock: 45, category: 1, description: "ستانلس ٧٥٠ مل، بتحافظ على البرودة ٢٤ ساعة.", image: img("1602143407151-7111542de6e8"), colors: ["أخضر", "أسود"] },
    { name: "كوتشي جري", price: 1350, compareAt: 1600, stock: 16, category: 1, description: "خفيف ونعل بيمتص الصدمات.", image: img("1542291026-7eec264c27ff"), sizes: ["40", "41", "42", "43", "44"] },
  ],
};

const BOOKS: DemoKit = {
  id: "books",
  categories: cats("كتب", "أدوات مكتبية"),
  products: [
    { name: "ديوان شعر", price: 180, stock: 40, category: 0, description: "طبعة ورق شمواه بغلاف مقوّى.", image: img("1544947950-fa07a98d237f") },
    { name: "نوتة سلك A5", price: 95, compareAt: 120, stock: 70, category: 1, description: "١٢٠ ورقة سطر، ورق ٨٠ جرام.", image: img("1531346878377-a5be20888e57") },
    { name: "قلم جل أسود", price: 35, stock: 4, category: 1, description: "سن ٠٫٥ مم، كتابة ناعمة من غير تبقيع.", image: img("1583485088034-697b5bc54ccd") },
  ],
};

const KIDS: DemoKit = {
  id: "kids",
  categories: cats("ألعاب"),
  products: [
    { name: "دبدوب قطيفة", price: 290, compareAt: 350, stock: 25, category: 0, description: "قطيفة ناعمة وآمنة للأطفال، ٤٠ سم.", image: img("1559454403-b8fb88521f11") },
    { name: "مكعبات تركيب ٥٠٠ قطعة", price: 550, stock: 18, category: 0, description: "بتنمّي الخيال والتركيز، من سن ٤ سنين.", image: img("1587654780291-39c9404d746b") },
    { name: "مجموعة روبوتات", price: 420, stock: 3, category: 0, description: "٦ روبوتات بتتحرك، بلاستيك آمن.", image: img("1558060370-d644479cb6f7") },
  ],
};

const DIGITAL: DemoKit = {
  id: "digital",
  categories: cats("كورسات", "ملفات جاهزة"),
  products: [
    { name: "كورس تصميم السوشيال ميديا", price: 750, compareAt: 1200, stock: 0, category: 0, description: "١٢ درس فيديو من الصفر للاحتراف، بتتفرج عليهم في أي وقت.", image: img("1516321318423-f06f85e504b3"), digital: true },
    { name: "باكدج قوالب كانفا", price: 250, stock: 0, category: 1, description: "٥٠ قالب بوست وستوري جاهزين تعدل عليهم.", image: img("1499750310107-5fef28a66643"), digital: true },
    { name: "بلانر شهري PDF", price: 90, stock: 0, category: 1, description: "تطبعه أو تكتب عليه من التابلت.", image: img("1531346878377-a5be20888e57"), digital: true },
  ],
};

const CARS: DemoKit = {
  id: "cars",
  categories: cats("قطع غيار", "إكسسوارات"),
  products: [
    { name: "طقم سير موتور", price: 1850, stock: 6, category: 0, description: "أصلي بضمان ٦ شهور، مع التركيب في الفرع.", image: img("1486262715619-67b85e0b08d3") },
    { name: "جلدة دركسيون", price: 250, compareAt: 320, stock: 40, category: 1, description: "جلد صناعي مانع للانزلاق، مقاس عالمي.", image: img("1449965408869-eaa3f722e40d") },
    { name: "شمع تلميع نانو سيراميك", price: 650, compareAt: 800, stock: 20, category: 1, description: "طبقة حماية للدهان بتعيش ٦ شهور، سهل تستخدمه في البيت.", image: img("1503376780353-7e6692767b70") },
  ],
};

/** Register's business types → kit. Anything unknown gets the fashion kit. */
const BY_BUSINESS_TYPE: Record<string, DemoKit> = {
  "ملابس وأزياء": FASHION,
  "إلكترونيات وتقنية": ELECTRONICS,
  "أغذية ومشروبات": FOOD,
  "صحة وجمال": BEAUTY,
  "صيدلية": BEAUTY,
  "منزل وديكور": HOME,
  "رياضة ولياقة": SPORTS,
  "كتب وتعليم": BOOKS,
  "مجوهرات وإكسسوارات": ACCESSORIES,
  "حرف يدوية": HOME,
  "خدمات رقمية": DIGITAL,
  "أطفال وألعاب": KIDS,
  "سيارات وقطع غيار": CARS,
};

export function demoKitFor(businessType: string | null | undefined): DemoKit {
  return BY_BUSINESS_TYPE[businessType?.trim() ?? ""] ?? FASHION;
}

export const DEMO_CUSTOMERS = [
  { name: "أحمد محمود", address: "١٢ شارع التحرير، الدقي", governorate: "giza" },
  { name: "سارة إبراهيم", address: "شارع ٩، المعادي", governorate: "cairo" },
  { name: "محمد خالد", address: "شارع الجمهورية، المنصورة", governorate: "dakahlia" },
  { name: "نورهان علي", address: "سموحة، شارع فوزي معاذ", governorate: "alexandria" },
  { name: "يوسف حسن", address: "التجمع الخامس، الحي الأول", governorate: "cairo" },
];

/** Marks everything the seeder creates, so it can be found and removed later. */
export const DEMO_SKU_PREFIX = "DEMO-";
export const DEMO_SESSION_PREFIX = "demo:";
export const DEMO_CUSTOMER_NOTE = "عميل تجريبي — اتضاف مع البيانات التجريبية";
