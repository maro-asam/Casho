import { useLang } from "../../_i18n/LanguageContext";
import { THEME_CATALOG } from "@/lib/themes-catalog/catalog";

const COUNT = THEME_CATALOG.length;

const copy = {
  ar: {
    crumbs: { home: "الرئيسية", themes: "ثيمات كاشو" },
    hero: {
      title: "اختار شكل متجرك",
      subtitle: `${COUNT} ثيم متصممين للسوق العربي، كلهم ضمن اشتراكك، وتغيّر بينهم وقت ما تحب.`,
      primary: "ابدأ مجانًا",
      secondary: "شوف كل الثيمات",
      wall: "متاجر على ثيمات كاشو",
      prev: "الثيم اللي قبله",
      next: "الثيم اللي بعده",
      pause: "وقّف الحركة",
      play: "شغّل الحركة",
    },
    gallery: {
      title: "كل الثيمات",
      search: "دوّر باسم الثيم أو المجال",
      clearSearch: "امسح البحث",
      filters: "الفلاتر",
      field: "مجال متجرك",
      style: "الستايل",
      live: "ليه متجر تجريبي شغال",
      reset: "امسح الكل",
      remove: "شيل {0}",
      sort: "الترتيب",
      sorts: { featured: "الأنسب ليك", popular: "الأكثر استخدامًا", newest: "الأحدث" },
      show: "اعرض {0}",
      close: "اقفل الفلاتر",
      empty: "مفيش ثيم بالمواصفات دي",
      emptyHint: "شيل فلتر أو اتنين وهتلاقي أكتر.",
      count: { one: "ثيم واحد", two: "ثيمين", few: "{0} ثيمات", many: "{0} ثيم" },
    },
    card: { new: "جديد", live: "مثال حي", view: "شوف الثيم" },
    why: {
      title: "موجود في كل ثيم",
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
      title: "أسئلة قبل ما تختار",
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
      startNote: "ضمن اشتراكك، وتقدر تغيّره بعدين.",
      demo: "افتح المتجر التجريبي",
      device: "حجم الشاشة",
      desktop: "كمبيوتر",
      phone: "موبايل",
      bestFor: "معمول لـ",
      fields: "المجالات",
      style: "الستايل",
      colors: "الألوان",
      colorsNote: "بتتغيّر من الاستوديو بلون البراند بتاعك.",
      about: "عن الثيم",
      highlights: "المميزات",
      previewNote: "رسم توضيحي لتقسيمة الثيم.",
      demoNote: "صورة من متجر كاشو التجريبي على الثيم ده.",
      related: "ثيمات قريبة منه",
      allThemes: "كل الثيمات",
    },
  },
  en: {
    crumbs: { home: "Home", themes: "Casho Themes" },
    hero: {
      title: "Pick your store's look",
      subtitle: `${COUNT} themes designed for Arabic shoppers, all included in your plan. Switch whenever you like.`,
      primary: "Start free",
      secondary: "See all themes",
      wall: "Stores on Casho themes",
      prev: "Previous theme",
      next: "Next theme",
      pause: "Pause",
      play: "Play",
    },
    gallery: {
      title: "All themes",
      search: "Search by theme or field",
      clearSearch: "Clear search",
      filters: "Filters",
      field: "Your field",
      style: "Style",
      live: "Has a live demo store",
      reset: "Clear all",
      remove: "Remove {0}",
      sort: "Sort",
      sorts: { featured: "Best fit", popular: "Most used", newest: "Newest" },
      show: "Show {0}",
      close: "Close filters",
      empty: "No theme matches these filters",
      emptyHint: "Remove one or two to see more.",
      count: { one: "1 theme", two: "2 themes", few: "{0} themes", many: "{0} themes" },
    },
    card: { new: "New", live: "Live example", view: "View theme" },
    why: {
      title: "In every theme",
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
      title: "Questions before you pick",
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
      startNote: "Included in your plan. Switch later if you like.",
      demo: "Open the demo store",
      device: "Screen size",
      desktop: "Desktop",
      phone: "Phone",
      bestFor: "Made for",
      fields: "Fields",
      style: "Style",
      colors: "Colors",
      colorsNote: "Change them to your brand color in the Studio.",
      about: "About this theme",
      highlights: "Features",
      previewNote: "A drawing of the theme's layout.",
      demoNote: "From Casho's demo store on this theme.",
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

/** "3 ثيمات": the theme count in words, with Arabic's plural forms. */
export function countLabel(c: ThemesCopy, n: number) {
  const f = c.gallery.count;
  return fill(n === 1 ? f.one : n === 2 ? f.two : n >= 3 && n <= 10 ? f.few : f.many, n);
}

/** Server-side Arabic copy for metadata and structured data. */
export const THEMES_FAQ_AR = copy.ar.faq.items;
