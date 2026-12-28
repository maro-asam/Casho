import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "كاشو Casho | تسجيل الدخول وإنشاء حساب",
  // Forgot / reset password have nothing to search for; login and register set their own.
  robots: { index: false, follow: true },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
