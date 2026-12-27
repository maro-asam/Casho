import { BookOpen, ClipboardPlus, Coffee, Flame, Gamepad2, Gift, PanelBottom, PenLine, ScanSearch, type LucideIcon } from "lucide-react";
import type { SectionKey, ThemeLayout, ThemePresetId } from "@/types/store-theme.types";
import { tr } from "@/lib/i18n/dashboard";
import { SECTION_META } from "./section-meta";

/**
 * What each theme has that the others don't, in one place: its own switches
 * (`ThemeLayout` booleans), its own home sections (read from `SECTION_META`'s
 * `themes`) and how to get the most out of it. The Studio's «مميزات الثيم»
 * screen, its home card and the theme picker all read this, so a new theme
 * only adds its entry here.
 */

type BoolLayoutKey = { [K in keyof ThemeLayout]-?: NonNullable<ThemeLayout[K]> extends boolean ? K : never }[keyof ThemeLayout];

export type ThemeSwitch = {
  key: BoolLayoutKey;
  icon: LucideIcon;
  tint: string;
  label: string;
  description: string;
  /** When to turn it off. */
  footer: string;
  /** Value when the merchant never touched it. */
  defaultOn: boolean;
};

export type ThemeTip = { title: string; body: string; href?: string; hrefLabel?: string };

type Entry = { switches?: () => ThemeSwitch[]; tips?: () => ThemeTip[] };

const PRODUCT_DETAILS = () => tr("المنتجات ← تعديل المنتج ← «خصائص مخصصة»");

const giftNote = (defaultOn: boolean): ThemeSwitch => ({
  key: "giftNote",
  icon: Gift,
  tint: "bg-(--sys-red)",
  label: tr("كارت إهداء مع الهدية"),
  description: tr("خانة في صفحة المنتج يكتب فيها العميل رسالة الكارت (اختياري)."),
  footer: tr("العميل بيكتب لمين الهدية والرسالة ومن مين، وبتظهرلك في الطلب عشان تكتبها على الكارت."),
  defaultOn,
});

const FEATURES: Partial<Record<ThemePresetId, Entry>> = {
  medical: {
    switches: () => [
      {
        key: "pharmacy",
        icon: ClipboardPlus,
        tint: "bg-(--sys-teal)",
        label: tr("مميزات الصيدلية"),
        description: tr("الروشتة على واتساب، اسأل الصيدلي، وتنبيه الاستشارة الطبية."),
        footer: tr("اقفلها لو متجرك مش صيدلية: الشكل زي ما هو، وزراير الروشتة بتبقى «كلّمنا واتساب»."),
        defaultOn: true,
      },
    ],
    tips: () => [{ title: tr("حط رقم واتساب"), body: tr("الروشتة وسؤال الصيدلي بيروحوا على رقم الواتساب بتاع المتجر."), href: "/settings", hrefLabel: tr("الإعدادات") }],
  },
  gym: {
    tips: () => [
      {
        title: tr("بيتغيّر لوحده حسب منتجاتك"),
        body: tr("النكهات وحاسبة البروتين بيظهروا بس لو أسامي منتجاتك أو أقسامك فيها مكملات (بروتين، كرياتين…). غير كده الثيم بيفضل عام."),
      },
    ],
  },
  market: {
    tips: () => [{ title: tr("قائمة المشتريات"), body: tr("العميل بيكتب اللي محتاجه وبيتبعتلك على واتساب، حتى لو المنتج مش متضاف على المتجر.") }],
  },
  arena: {
    switches: () => [
      {
        key: "playerId",
        icon: Gamepad2,
        tint: "bg-(--sys-indigo)",
        label: tr("معرّف اللاعب"),
        description: tr("صفحة اللعبة بتطلب معرّف اللاعب (ID) واسمه، ويظهرولك في الطلب."),
        footer: tr("اقفلها لو بتبيع أكواد أو كروت هدايا مش محتاجة حساب: الطلب بيتأكد من غير خانة المعرّف."),
        defaultOn: true,
      },
    ],
    tips: () => [
      { title: tr("كل لعبة قسم"), body: tr("اعمل قسم لكل لعبة بصورتها، وكل باقة شحن منتج جواه. كارت اللعبة بيكتب «يبدأ من» أرخص باقة."), href: "/categories", hrefLabel: tr("التصنيفات") },
    ],
  },
  bunn: {
    switches: () => [
      {
        key: "grind",
        icon: Coffee,
        tint: "bg-(--sys-orange)",
        label: tr("اختيار الطحنة"),
        description: tr("البن الحبوب بيطلب من العميل يختار الطحنة (حبوب، إسبريسو، تركي، فلتر…)، وبتظهرلك في الطلب."),
        footer: tr("اقفلها لو بتبيع البن مطحون جاهز: صفحة البن هتطلب من غير الطحنة."),
        defaultOn: true,
      },
    ],
    tips: () => [
      {
        title: tr("كارت البن بيتملى من بيانات منتجك"),
        body: tr("اكتب في {0}: المنشأ، المعالجة، التحميص، النكهات، الوزن. هيظهروا على الكارت ومقياس التحميص وخريطة المنشأ.", PRODUCT_DETAILS()),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
    ],
  },
  marsam: {
    switches: () => [
      {
        key: "brief",
        icon: PenLine,
        tint: "bg-(--sys-indigo)",
        label: tr("البريف مع الطلب"),
        description: tr("العميل بيكتب اسم البراند وفكرته وهو بيطلب الخدمة (اختياري)، وبيظهرولك في الطلب."),
        footer: tr("بيظهر في الخدمات بس: المنتجات اللي في خصائصها «مدة التسليم» أو «التعديلات» أو «المقترحات»."),
        defaultOn: true,
      },
    ],
    tips: () => [
      {
        title: tr("خلّي المنتج خدمة"),
        body: tr("اكتب في {0}: مدة التسليم، التعديلات، المقترحات، الملفات. المنتج هيظهر كخدمة بمدتها وعدد تعديلاتها.", PRODUCT_DETAILS()),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
    ],
  },
  hendam: {
    tips: () => [
      {
        title: tr("جدول المقاسات بيظهر لوحده"),
        body: tr("لو مقاسات منتجاتك حروف (S، M، L…) أو أرقام جزم، صفحة المنتج بتعرض جدول مقاسات بالمقاسات اللي عندك بس."),
      },
    ],
  },
  farha: {
    switches: () => [giftNote(true)],
    tips: () => [
      { title: tr("المناسبات الجاية"), body: tr("سمّي قسم باسم المناسبة (عيد الأم، عيد الحب، رمضان…) وكارت المناسبة هيودّي عليه."), href: "/categories", hrefLabel: tr("التصنيفات") },
    ],
  },
  mawj: { switches: () => [giftNote(false)] },
  nesma: {
    tips: () => [{ title: tr("صورك بتظهر كاملة"), body: tr("صمّم البانرات وصور الأقسام والكلام جواها: الثيم بيعرضها بمقاسها من غير قص."), href: "/banners", hrefLabel: tr("البانرز") }],
  },
  beit: {
    tips: () => [
      {
        title: tr("كارت المقاسات"),
        body: tr("اكتب في {0}: العرض، العمق، الارتفاع (أو الأبعاد 220×92×84)، الخامة، الضمان. صفحة المنتج هترسم القطعة بمقاساتها.", PRODUCT_DETAILS()),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
    ],
  },
  waraq: {
    switches: () => [
      {
        key: "books",
        icon: BookOpen,
        tint: "bg-(--sys-indigo)",
        label: tr("شكل الكتب"),
        description: tr("الكتاب يظهر بغلاف وكعب واسم المؤلف، وفي صفحته كارت فيه دار النشر وعدد الصفحات والطبعة."),
        footer: tr("بيشتغل على المنتجات اللي في خصائصها «المؤلف» أو «دار النشر» أو «ISBN» بس، وباقي المنتجات بتفضل زي ما هي."),
        defaultOn: true,
      },
    ],
    tips: () => [
      {
        title: tr("خلّي المنتج كتاب"),
        body: tr("اكتب في {0}: المؤلف، دار النشر، عدد الصفحات، ISBN. المنتج هيظهر كتاب بغلاف واسم المؤلف.", PRODUCT_DETAILS()),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
    ],
  },
  clothes: {
    switches: () => [
      {
        key: "stickyBuy",
        icon: PanelBottom,
        tint: "bg-(--sys-indigo)",
        label: tr("زرار الشراء ثابت تحت"),
        description: tr("لما العميل ينزل في صفحة المنتج، شريط بالسعر و«أضف للحقيبة» بيفضل ظاهر تحت الشاشة."),
        footer: tr("بيزوّد الإضافة للسلة على الموبايل. اقفله لو عايز الصفحة أهدى."),
        defaultOn: true,
      },
      {
        key: "stockCount",
        icon: Flame,
        tint: "bg-(--sys-orange)",
        label: tr("عدّاد «فاضل كام قطعة»"),
        description: tr("«فاضل ٣ بس» على الكارت وفي صفحة المنتج لما المخزون الحقيقي يبقى ٥ أو أقل."),
        footer: tr("الرقم من مخزونك الحقيقي. اقفله لو مش بتحدّث المخزون أول بأول."),
        defaultOn: true,
      },
    ],
    tips: () => [
      {
        title: tr("المقاسات بتتضاف من الكارت"),
        body: tr("القطعة اللي ليها مقاسات ولون واحد، العميل يختار مقاسها ويضيفها من الكارت على طول. ضيف المقاسات في المنتج."),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
      {
        title: tr("صورة تانية لكل قطعة"),
        body: tr("أول ما العميل يقف على الكارت، الصورة التانية بتظهر. ارفع صورتين على الأقل لكل منتج."),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
      {
        title: tr("شريط الإعلانات بيتحرك"),
        body: tr("من «الصفحة» ← الهيدر والفوتر اكتب أكتر من رسالة في شريط الإعلانات وافصل بينهم بـ | وهيلفّوا ورا بعض."),
      },
    ],
  },
  warsha: {
    switches: () => [
      {
        key: "fitCheck",
        icon: ScanSearch,
        tint: "bg-(--sys-green)",
        label: tr("يناسب الموديل بتاعي؟"),
        description: tr("المتجر يفتكر موديل العميل، ويكتب «يناسبك» على الكارت ويجاوبه في صفحة المنتج."),
        footer: tr("بيشتغل على المنتجات اللي في خصائصها «يناسب» بس، وباقي المنتجات بتفضل زي ما هي."),
        defaultOn: true,
      },
      {
        key: "stickyBuy",
        icon: PanelBottom,
        tint: "bg-(--sys-indigo)",
        label: tr("زرار الشراء ثابت تحت"),
        description: tr("لما العميل ينزل في صفحة المنتج، شريط بالسعر و«أضف للسلة» بيفضل ظاهر تحت الشاشة."),
        footer: tr("بيزوّد الإضافة للسلة على الموبايل. اقفله لو عايز الصفحة أهدى."),
        defaultOn: true,
      },
      {
        key: "stockCount",
        icon: Flame,
        tint: "bg-(--sys-orange)",
        label: tr("عدّاد «فاضل كام قطعة»"),
        description: tr("«فاضل ٣ بس» على الكارت وفي صفحة المنتج لما المخزون الحقيقي يبقى ٥ أو أقل."),
        footer: tr("الرقم من مخزونك الحقيقي. اقفله لو مش بتحدّث المخزون أول بأول."),
        defaultOn: true,
      },
    ],
    tips: () => [
      {
        title: tr("اكتب المنتج يناسب إيه"),
        body: tr("في {0} ضيف خاصية اسمها «يناسب» وقيمتها زي: تويوتا كورولا 2014-2019، هيونداي النترا 2016-2020. القسم والفلتر هيتملوا لوحدهم.", PRODUCT_DETAILS()),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
      {
        title: tr("رقم القطعة في خانة الـ SKU"),
        body: tr("العميل يقدر يدوّر بيه في البحث، وبيظهر في صفحة المنتج بضغطة نسخ."),
        href: "/products",
        hrefLabel: tr("المنتجات"),
      },
      {
        title: tr("مش بتبيع قطع غيار؟"),
        body: tr("الثيم مش بيذكر أي مجال. المنتجات اللي ملهاش «يناسب» بتظهر عادي، ومن غيرها القسم بيختفي لوحده."),
      },
    ],
  },
};

export function themeSwitches(id: ThemePresetId): ThemeSwitch[] {
  return FEATURES[id]?.switches?.() ?? [];
}

export function themeTips(id: ThemePresetId): ThemeTip[] {
  return FEATURES[id]?.tips?.() ?? [];
}

/** Home sections only this theme (or a few) offers. */
export function themeSections(id: ThemePresetId): SectionKey[] {
  return (Object.keys(SECTION_META) as SectionKey[]).filter((k) => SECTION_META[k].themes?.includes(id));
}

/** Switches + sections: what the picker and the home card count. */
export function themeFeatureCount(id: ThemePresetId) {
  return themeSwitches(id).length + themeSections(id).length;
}

export function hasThemeFeatures(id: ThemePresetId) {
  return themeFeatureCount(id) > 0 || themeTips(id).length > 0;
}

export function switchValue(sw: ThemeSwitch, layout: ThemeLayout) {
  const v = layout[sw.key];
  return v === undefined ? sw.defaultOn : v === true;
}

// ─── The theme's own names for the shared layout choices ─────────────────────

/**
 * «كامل الشاشة» means the open notebook in Waraq and the showroom in Beit:
 * each theme names the layout choices it draws its own way, so the merchant
 * knows what they'll get. Unnamed values keep the generic label.
 */
export type LookKind = "heroStyle" | "productCardStyle" | "categoryCardStyle";
type LookNames = { [K in LookKind]?: Partial<Record<ThemeLayout[K], string>> };

const LOOK_NAMES: Partial<Record<ThemePresetId, () => LookNames>> = {
  waraq: () => ({
    heroStyle: { fullscreen: tr("الكشكول المفتوح"), minimal: tr("كشكول الترحيب") },
    categoryCardStyle: { square: tr("ورق ملاحظات") },
    productCardStyle: { default: tr("كارت مسطّر") },
  }),
  beit: () => ({ heroStyle: { fullscreen: tr("المعرض") }, categoryCardStyle: { square: tr("أوض المعرض") } }),
  bunn: () => ({
    heroStyle: { split: tr("الفنجان"), fullscreen: tr("اللوحة"), compact: tr("المنيو"), minimal: tr("الرف") },
    categoryCardStyle: { circle: tr("فناجين"), pill: tr("منيو الكافيه") },
    productCardStyle: { default: tr("ملصق البن") },
  }),
  farha: () => ({
    heroStyle: { split: tr("علبة الهدية"), fullscreen: tr("الشريطة") },
    categoryCardStyle: { square: tr("هدايا متغلفة") },
    productCardStyle: { default: tr("تيكت السعر") },
  }),
  qirat: () => ({
    heroStyle: { fullscreen: tr("الفاترينة"), split: tr("الأتيليه"), minimal: tr("الصينية") },
    categoryCardStyle: { circle: tr("ميداليات") },
    productCardStyle: { elegant: tr("على طبق"), bold: tr("قطيفة") },
  }),
  marsam: () => ({
    heroStyle: { split: tr("الكانفاس"), compact: tr("شريط الفيلم") },
    categoryCardStyle: { square: tr("فريمات"), pill: tr("لوحة الطبقات") },
    productCardStyle: { default: tr("فريم بسعره") },
  }),
  hendam: () => ({
    heroStyle: { fullscreen: tr("الحملة"), compact: tr("اللوك بوك"), minimal: tr("الراك") },
    categoryCardStyle: { square: tr("لوكات طويلة") },
  }),
  clothes: () => ({
    heroStyle: { fullscreen: tr("سلايدشو بالعدّاد"), compact: tr("اللوك بوك"), minimal: tr("الراك") },
    categoryCardStyle: { circle: tr("دواير ستوري") },
    productCardStyle: { default: tr("بالمقاسات على الكارت") },
  }),
  warsha: () => ({
    heroStyle: { fullscreen: tr("سلايدشو فوق لوحة الموديل") },
    categoryCardStyle: { square: tr("أدراج القطع") },
    productCardStyle: { default: tr("ورقة كتالوج") },
  }),
  riwaq: () => ({ heroStyle: { split: tr("جنب القوس") }, categoryCardStyle: { square: tr("أقواس") }, productCardStyle: { elegant: tr("بطاقة الكتالوج") } }),
  nesma: () => ({ heroStyle: { fullscreen: tr("البوستر") }, categoryCardStyle: { square: tr("صورك كاملة") } }),
  mawj: () => ({ heroStyle: { fullscreen: tr("الشط") }, categoryCardStyle: { square: tr("كروت بوستال") }, productCardStyle: { default: tr("صدفة بيضا") } }),
  market: () => ({ categoryCardStyle: { square: tr("أيقونات تطبيقات") }, productCardStyle: { default: tr("بعداد الكمية") } }),
  gym: () => ({ categoryCardStyle: { circle: tr("أطباق حديد") }, productCardStyle: { bold: tr("طبق حديد") } }),
  arena: () => ({ categoryCardStyle: { square: tr("أيقونات الألعاب") }, productCardStyle: { default: tr("كارت زجاج") } }),
  medical: () => ({ heroStyle: { split: tr("سلايدر وعمود الروشتة") } }),
  stage: () => ({ heroStyle: { minimal: tr("المنصة") } }),
};

/** This theme's name for a layout value, if it draws it its own way. */
export function lookName<K extends LookKind>(id: ThemePresetId, kind: K, value: ThemeLayout[K]): string | undefined {
  return (LOOK_NAMES[id]?.()[kind] as Partial<Record<string, string>> | undefined)?.[value as string];
}

/** The theme's own looks for its default layout, in reading order (hero, categories, cards). */
export function signatureLooks(id: ThemePresetId, layout: Pick<ThemeLayout, LookKind>): string[] {
  return (["heroStyle", "categoryCardStyle", "productCardStyle"] as const)
    .map((kind) => lookName(id, kind, layout[kind]))
    .filter((n): n is string => Boolean(n));
}
