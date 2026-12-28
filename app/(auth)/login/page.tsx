import type { Metadata } from "next";
import { APP_HOST_URL, sitePageMetadata } from "@/lib/seo/site";
import { AuthSplit } from "../_components/auth-split";
import { LoginAside } from "../_components/login-aside";
import { LoginForm } from "../_components/forms/login-form";

export const metadata: Metadata = {
  ...sitePageMetadata({
    title: "تسجيل الدخول | كاشو Casho",
    description: "ادخل على لوحة تحكم متجرك في كاشو: الطلبات والمنتجات والمخزون والكاشير والتقارير من مكان واحد.",
    path: `${APP_HOST_URL}/login`,
  }),
  robots: { index: true, follow: true },
};

// Errors the Google OAuth callback redirects back with.
const GOOGLE_ERRORS: Record<string, string> = {
  google_cancelled: "لغيت الدخول بـ Google. جرّب تاني أو ادخل بالإيميل.",
  google_failed: "مقدرناش نكمّل الدخول بـ Google. جرّب تاني بعد شوية.",
  google_unverified: "إيميل حساب Google ده مش متأكد منه. أكّده الأول أو ادخل بالإيميل وكلمة المرور.",
  google_mismatch: "الإيميل ده مربوط بحساب Google تاني. ادخل بالإيميل وكلمة المرور، أو كلّمنا نساعدك.",
  google_expired: "وقت التسجيل بـ Google خلص. دوس على زرار Google تاني وكمّل بيانات متجرك.",
  no_store: "حسابك مش مربوط بأي متجر دلوقتي. لو كنت في فريق متجر، كلّم صاحبه.",
  locked: "الحساب ده موقوف. كلّم صاحب المتجر.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return (
    <AuthSplit aside={<LoginAside />} switchPrompt="معندكش حساب؟" switchLabel="اعمل متجرك" switchHref="/register">
      <LoginForm notice={error ? GOOGLE_ERRORS[error] : undefined} />
    </AuthSplit>
  );
}
