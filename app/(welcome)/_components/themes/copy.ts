import { useLang } from "../../_i18n/LanguageContext";
import { THEME_CATALOG } from "@/lib/themes-catalog/catalog";

const COUNT = THEME_CATALOG.length;

const copy = {
  ar: {
    crumbs: { home: "الرئيسية", themes: "ثيمات كاشو" },
    hero: {
      eyebrow: "ثيمات كاشو",
      title: "ثيم لكل متجر.",
      accent: "جاهز في دقيقة.",
      subtitle: `${COUNT} ثيم متصممين للسوق العربي، كل واحد معمول لمجال: ملابس، مجوهرات، أثاث، قهوة، صيدليات، شحن ألعاب وأكتر. اختار ثيمك، حط منتجاتك، وابدأ تبيع.`,
      primary: "ابدأ مجانًا",
      secondary: "تصفّح الثيمات",
      facts: [`${COUNT} ثيم`, "فاتح وغامق", "عربي وإنجليزي", "بتتغيّر من غير ما تخسر منتج"],
    },
    trending: { eyebrow: "الأكثر استخدامًا", title: "الثيمات اللي التجار بيختاروها دلوقتي.", rank: "الأكثر استخدامًا رقم {0}" },
    fresh: { eyebrow: "جديد في كاشو", title: "آخر ثيمات نزلت." },
    explorer: {
      eyebrow: "كل الثيمات",
      title: "اختار حسب مجالك.",
      all: "الكل",
      search: "دوّر على ثيم أو مجال…",
      count: "{0} ثيم",
      empty: "مفيش ثيم بالاسم ده. جرّب كلمة تانية أو اختار «الكل».",
      clear: "امسح البحث",
    },
    card: { new: "جديد", live: "مثال حي", view: "شوف الثيم" },
    why: {
      eyebrow: "في كل ثيم",
      title: "مش بس شكل. متجر كامل.",
      items: [
        { title: "استوديو من غير كود", text: "الألوان والخطوط والأقسام والترتيب بتتغير بالسحب والضغط، وتشوف التغيير على متجرك قبل ما تنشره." },
        { title: "غيّر الثيم في ثانية", text: "منتجاتك وأقسامك وطلباتك ثابتة. بتغيّر الشكل بس، ومفيش حاجة بتضيع." },
        { title: "معمول للموبايل الأول", text: "أغلب عملائك على الموبايل، فكل ثيم متصمم للشاشة الصغيرة الأول وبعدين الكبيرة." },
        { title: "جاهز لجوجل", text: "عناوين ووصف وخريطة موقع وبيانات منظمة لكل منتج، عشان متجرك يظهر في البحث." },
        { title: "عربي وإنجليزي", text: "اتجاه من اليمين للشمال صح، وخطوط عربية حلوة، ولو متجرك إنجليزي بيتقلب لوحده." },
        { title: "كل أدوات البيع", text: "الدفع عند الاستلام، فودافون كاش وإنستاباي، الكوبونات، تتبع الطلب، والشحن، في كل الثيمات." },
      ],
    },
    faq: {
      eyebrow: "أسئلة عن الثيمات",
      title: "قبل ما تختار.",
      items: [
        { q: "الثيمات بفلوس زيادة؟", a: "لا. كل ثيمات كاشو ضمن اشتراكك، وتقدر تجرب أي ثيم وتغيّره وقت ما تحب." },
        { q: "لو غيّرت الثيم بعدين، هخسر منتجاتي؟", a: "لا. المنتجات والأقسام والطلبات والعملاء متخزنين في متجرك مش في الثيم. الثيم بيغيّر الشكل بس." },
        { q: "محتاج أعرف برمجة؟", a: "خالص. كل حاجة بتتظبط من الاستوديو: الألوان والخط والأقسام وترتيبها والبانرات، وبتشوف التغيير قبل ما تنشره." },
        { q: "الثيم ينفع لمجال غير اللي معمول له؟", a: "أغلب الثيمات بتنفع لأي مجال، والأجزاء الخاصة بمجال معين (زي الروشتة في ميديكال أو الـ ID في أرينا) بتتقفل بزرار." },
        { q: "متجري هيبان حلو على الموبايل؟", a: "أيوه. كل ثيم متصمم للموبايل الأول، وفيه وضع فاتح وغامق." },
        { q: "أقدر أعمل متجر بالإنجليزي؟", a: "أيوه. اختار لغة المتجر إنجليزي والثيم بيتقلب من الشمال لليمين بكل نصوصه." },
      ],
    },
    detail: {
      start: "ابدأ بالثيم ده",
      demo: "شوف المثال الحي",
      noDemo: "المثال الحي جاي قريب",
      fields: "يناسب",
      colors: "ألوانه الأساسية",
      colorsNote: "وتقدر تغيّرهم من الاستوديو بلون البراند بتاعك.",
      highlightsEyebrow: "إيه اللي فيه",
      highlightsTitle: "معمول عشان {0}.",
      desktop: "على الكمبيوتر",
      phone: "على الموبايل",
      previewNote: "معاينة لشكل الثيم. المثال الحي بمنتجات حقيقية جاي قريب.",
      demoNote: "صور من متجر كاشو التجريبي بالثيم ده.",
      related: "ثيمات شبهه",
      allThemes: "كل الثيمات",
    },
  },
  en: {
    crumbs: { home: "Home", themes: "Casho Themes" },
    hero: {
      eyebrow: "Casho Themes",
      title: "A theme for every store.",
      accent: "Ready in a minute.",
      subtitle: `${COUNT} themes designed for Arabic shoppers, each made for a field: clothing, jewelry, furniture, coffee, pharmacies, game top-ups and more. Pick yours, add your products and start selling.`,
      primary: "Start free",
      secondary: "Browse themes",
      facts: [`${COUNT} themes`, "Light and dark", "Arabic and English", "Switch without losing a product"],
    },
    trending: { eyebrow: "Trending", title: "The themes merchants are choosing right now.", rank: "Trending #{0}" },
    fresh: { eyebrow: "New on Casho", title: "The latest themes." },
    explorer: {
      eyebrow: "All themes",
      title: "Pick by your field.",
      all: "All",
      search: "Search a theme or field…",
      count: "{0} themes",
      empty: "No theme matches that. Try another word or pick “All”.",
      clear: "Clear search",
    },
    card: { new: "New", live: "Live example", view: "View theme" },
    why: {
      eyebrow: "In every theme",
      title: "Not just a look. A whole store.",
      items: [
        { title: "A Studio, no code", text: "Colors, fonts, sections and order change with a drag and a tap, and you see it on your store before publishing." },
        { title: "Switch in a second", text: "Your products, categories and orders stay put. Only the look changes, and nothing is lost." },
        { title: "Phone first", text: "Most of your shoppers are on phones, so every theme is designed for the small screen first." },
        { title: "Ready for Google", text: "Titles, descriptions, a sitemap and structured data for every product, so your store shows up in search." },
        { title: "Arabic and English", text: "Proper right-to-left layout and beautiful Arabic fonts; an English store flips by itself." },
        { title: "Every selling tool", text: "Cash on delivery, Vodafone Cash and InstaPay, coupons, order tracking and shipping, in every theme." },
      ],
    },
    faq: {
      eyebrow: "Theme questions",
      title: "Before you pick.",
      items: [
        { q: "Do themes cost extra?", a: "No. Every Casho theme is included in your plan, and you can try and switch themes any time." },
        { q: "If I switch themes later, do I lose my products?", a: "No. Products, categories, orders and customers live in your store, not the theme. A theme only changes the look." },
        { q: "Do I need to code?", a: "Not at all. Everything is set in the Studio: colors, font, sections, their order and banners, with a preview before you publish." },
        { q: "Can I use a theme outside its field?", a: "Most themes fit any field, and the field-specific parts (like prescriptions in Medical or the player ID in Arena) switch off." },
        { q: "Will my store look good on phones?", a: "Yes. Every theme is designed phone-first, with light and dark modes." },
        { q: "Can my store be in English?", a: "Yes. Pick English as the store language and the theme flips left-to-right with all its text." },
      ],
    },
    detail: {
      start: "Start with this theme",
      demo: "See the live example",
      noDemo: "Live example coming soon",
      fields: "Made for",
      colors: "Its main colors",
      colorsNote: "Change them to your brand color in the Studio.",
      highlightsEyebrow: "What's inside",
      highlightsTitle: "Made for {0}.",
      desktop: "On desktop",
      phone: "On phones",
      previewNote: "A preview of the theme's look. A live example with real products is coming soon.",
      demoNote: "Screens from Casho's demo store on this theme.",
      related: "Similar themes",
      allThemes: "All themes",
    },
  },
};

export type ThemesCopy = (typeof copy)["ar"];

export function useThemesCopy(): ThemesCopy {
  const { lang } = useLang();
  return copy[lang] as ThemesCopy;
}

/** `{0}` → value. */
export function fill(text: string, ...values: (string | number)[]) {
  return values.reduce<string>((s, v, i) => s.replace(`{${i}}`, String(v)), text);
}

/** Server-side Arabic copy for metadata and structured data. */
export const THEMES_FAQ_AR = copy.ar.faq.items;
