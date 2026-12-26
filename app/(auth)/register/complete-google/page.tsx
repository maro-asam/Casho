import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import { getCurrentSession } from "@/lib/auth/session";
import { PENDING_GOOGLE_COOKIE, verifyPendingGoogleAuth } from "@/lib/auth/pending-google-auth";
import { SIGNUP_REF_COOKIE, resolveFirstReferral } from "@/lib/sales/attribution";
import { CompleteGoogleForm } from "../../_components/forms/complete-google-form";

export default async function CompleteGooglePage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(PENDING_GOOGLE_COOKIE)?.value;

  const googleData = token ? verifyPendingGoogleAuth(token) : null;
  if (!googleData) {
    // A finished signup clears the cookie, and Next re-renders this page in the
    // same response — so "no cookie" with a session means it worked. Sending
    // that to /register made every successful Google signup look failed. The
    // dashboard passes a new store on to onboarding.
    if (await getCurrentSession()) redirect("/dashboard");
    redirect("/login?error=google_expired");
  }

  // Carried across the Google round trip in the remembered referral cookie.
  const referral = await resolveFirstReferral((await searchParams).ref, cookieStore.get(SIGNUP_REF_COOKIE)?.value);

  return (
    <div
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-background px-6 py-12"
    >
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link href="/">
            <Image
              src="/logo.svg"
              alt="Casho"
              width={44}
              height={44}
              priority
              className="rounded-xl"
            />
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            أكمل بيانات متجرك
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            خطوة أخيرة وهيبدأ متجرك 🚀
          </p>
        </div>

        <CompleteGoogleForm email={googleData.email} name={googleData.name} refCode={referral?.code} />

        <p className="mt-8 text-center text-xs text-muted-foreground">
          باستخدامك كاشو، أنت توافق على الشروط وسياسة الخصوصية
        </p>
      </div>
    </div>
  );
}
