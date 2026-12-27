import Link from "next/link";
import { SearchX } from "lucide-react";

import { Unavailable, appleButton } from "@/components/saas-page";

export default function NotFound() {
  return (
    <main dir="rtl" className="apple-ui grid min-h-dvh place-items-center bg-background px-4 py-10 text-foreground">
      <section className="apple-card w-full max-w-lg">
        <h1 className="sr-only">الصفحة غير موجودة</h1>
        <Unavailable
          icon={SearchX}
          title="الصفحة غير موجودة"
          description="الرابط ممكن يكون غلط، أو الصفحة اتنقلت أو اتمسحت. راجع الرابط أو ارجع للرئيسية."
          action={
            <Link href="/" className={appleButton.filled}>
              الرجوع للرئيسية
            </Link>
          }
        />
      </section>
    </main>
  );
}
