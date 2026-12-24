import { BookOpen } from "lucide-react";

import type { BookFact, BookFactKey } from "@/lib/products/books";
import { st } from "@/lib/i18n/storefront";

const LABEL: Record<BookFactKey, () => string> = {
  author: () => st("المؤلف"),
  translator: () => st("ترجمة"),
  publisher: () => st("دار النشر"),
  pages: () => st("عدد الصفحات"),
  cover: () => st("الغلاف"),
  edition: () => st("الطبعة"),
  year: () => st("سنة النشر"),
  language: () => st("اللغة"),
  isbn: () => st("ISBN"),
  age: () => st("السن المناسب"),
};

/** A book's facts as a library card: a ruled index card with a red margin,
 *  one row per fact the merchant wrote (never one they didn't). Shown only
 *  for books (lib/products/books.ts) and hidden by CSS when the merchant turns
 *  the book look off (`[data-books="off"]`). */
export default function BookCard({ facts }: { facts: BookFact[] }) {
  if (facts.length === 0) return null;
  return (
    <section className="wq-bookcard wq-bookonly" aria-label={st("بيانات الكتاب")}>
      <p className="wq-bookcard-head">
        <BookOpen aria-hidden />
        {st("بيانات الكتاب")}
      </p>
      <dl>
        {facts.map((f) => (
          <div key={f.key}>
            <dt>{LABEL[f.key]()}</dt>
            <dd dir={f.key === "isbn" ? "ltr" : undefined}>{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
