"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { CheckCircle2, Loader2, PenLine, Star, X } from "lucide-react";

import { SubmitProductReviewAction } from "@/actions/store/product-review.actions";
import type { ReviewField } from "@/lib/reviews/rules";
import { cn } from "@/lib/utils";
import { st, stv } from "@/lib/i18n/storefront";

/** The theme's own classes and colors — the form's layout, rules and copy are shared. */
export type ReviewSkin = {
  label: string;
  field: string;
  /** Submit. */
  button: string;
  /** "Write a review". */
  secondary: string;
  /** The form's surface. */
  panel: string;
  /** CSS colors: sent / an error / a chosen star. */
  ok: string;
  bad: string;
  star: string;
};

const RATING_WORDS = () => [st("وحش"), st("مش حلو"), st("كويس"), st("حلو جدًا"), st("ممتاز")];

/**
 * "Write a review" on the product page, shared by every theme. Shown only when
 * the merchant takes shoppers' reviews; a sent review waits for their approval,
 * so the shopper is told it will show after the store checks it.
 */
export function WriteReview({
  storeSlug,
  productId,
  skin,
  first = false,
  className,
}: {
  storeSlug: string;
  productId: string;
  skin: ReviewSkin;
  /** No reviews yet: invite the first one. */
  first?: boolean;
  className?: string;
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<{ message: string; field?: ReviewField } | null>(null);
  const [sentAs, setSentAs] = useState<string | null>(null);
  const [pending, start] = useTransition();

  /** Typing into the field an error points at clears that error. */
  const edited = (field: ReviewField) => {
    if (error?.field === field) setError(null);
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const result = await SubmitProductReviewAction(storeSlug, productId, { rating, name, content, phone, website });
      if (result.ok) {
        setError(null);
        setSentAs(name.trim());
        return;
      }
      setError({ message: stv(result.message), field: result.field });
      const target = result.field && formRef.current?.querySelector<HTMLElement>(`[data-field="${result.field}"]`);
      target?.focus();
    });
  }

  if (sentAs !== null) {
    return (
      <div role="status" className={cn(skin.panel, "flex max-w-2xl items-start gap-3", className)}>
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" style={{ color: skin.ok }} aria-hidden />
        <div className="min-w-0">
          <p className="font-semibold">{sentAs ? st("شكرًا يا {0}!", sentAs) : st("شكرًا!")}</p>
          <p className="mt-1 text-sm leading-6 opacity-80">{st("تقييمك وصل للمتجر، وهيظهر هنا بعد ما يراجعه.")}</p>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
        <p className="text-sm leading-6 opacity-80">
          {first ? st("لسه محدش قيّم المنتج ده — كن أول واحد يقول رأيه.") : st("جرّبت المنتج ده؟ قول رأيك للناس.")}
        </p>
        <button type="button" onClick={() => setOpen(true)} aria-expanded={false} aria-controls={`${id}-form`} className={cn(skin.secondary, "inline-flex items-center gap-2")}>
          <PenLine className="size-4" aria-hidden />
          {st("اكتب تقييم")}
        </button>
      </div>
    );
  }

  const shown = hover || rating;
  const words = RATING_WORDS();
  const fieldError = (field: ReviewField) =>
    error?.field === field ? (
      <p id={`${id}-${field}-error`} role="alert" className="mt-1.5 text-xs leading-5" style={{ color: skin.bad }}>
        {error.message}
      </p>
    ) : null;
  const invalid = (field: ReviewField) => (error?.field === field ? { "aria-invalid": true, "aria-describedby": `${id}-${field}-error` } : {});

  return (
    <form id={`${id}-form`} ref={formRef} onSubmit={submit} noValidate className={cn(skin.panel, "relative max-w-2xl space-y-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-semibold">{st("اكتب تقييمك")}</p>
          <p className="mt-1 text-xs leading-5 opacity-75">{st("هيظهر في صفحة المنتج بعد ما المتجر يراجعه.")}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          aria-label={st("إغلاق")}
          className="-m-2 grid size-10 shrink-0 place-items-center rounded-full opacity-70 transition-opacity hover:opacity-100"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <fieldset>
        <legend className={cn(skin.label, "mb-1.5 block")}>{st("تقييمك")}</legend>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className="grid size-11 cursor-pointer place-items-center" onMouseEnter={() => setHover(value)}>
                <input
                  type="radio"
                  name={`${id}-rating`}
                  value={value}
                  checked={rating === value}
                  onChange={() => {
                    setRating(value);
                    edited("rating");
                  }}
                  className="peer sr-only"
                  aria-label={st("{0} من ٥", value)}
                  {...(value === 1 ? { "data-field": "rating", ...invalid("rating") } : {})}
                />
                <Star
                  aria-hidden
                  className="size-7 rounded-sm transition-transform peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current"
                  style={value <= shown ? { color: skin.star, fill: skin.star } : { opacity: 0.35 }}
                />
              </label>
            ))}
          </div>
          {shown > 0 && <span className="text-sm opacity-80">{words[shown - 1]}</span>}
        </div>
        {fieldError("rating")}
      </fieldset>

      <div>
        <label htmlFor={`${id}-name`} className={cn(skin.label, "mb-1.5 block")}>
          {st("اسمك")}
        </label>
        <input
          id={`${id}-name`}
          data-field="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            edited("name");
          }}
          required
          maxLength={60}
          autoComplete="name"
          className={skin.field}
          {...invalid("name")}
        />
        <p className="mt-1.5 text-xs leading-5 opacity-70">{st("هيظهر جنب تقييمك.")}</p>
        {fieldError("name")}
      </div>

      <div>
        <label htmlFor={`${id}-content`} className={cn(skin.label, "mb-1.5 block")}>
          {st("رأيك في المنتج")}
        </label>
        <textarea
          id={`${id}-content`}
          data-field="content"
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            edited("content");
          }}
          required
          maxLength={2000}
          rows={4}
          placeholder={st("إيه اللي عجبك؟ وإيه اللي كان ممكن يبقى أحسن؟")}
          className={skin.field}
          style={{ height: "auto", minHeight: "7.5rem", paddingBlock: "0.75rem", resize: "vertical", lineHeight: 1.7 }}
          {...invalid("content")}
        />
        {fieldError("content")}
      </div>

      <div>
        <label htmlFor={`${id}-phone`} className={cn(skin.label, "mb-1.5 block")}>
          {st("رقم الموبايل")} <span className="text-xs font-normal opacity-70">({st("اختياري")})</span>
        </label>
        <input
          id={`${id}-phone`}
          data-field="phone"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            edited("phone");
          }}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          maxLength={20}
          placeholder="01xxxxxxxxx"
          className={skin.field}
          {...invalid("phone")}
        />
        <p className="mt-1.5 text-xs leading-5 opacity-70">{st("مش هيظهر لحد. لو طلبت بيه المنتج ده قبل كده، المتجر يقدر يوثّق إنك اشتريته.")}</p>
        {fieldError("phone")}
      </div>

      {/* Honeypot: hidden from people and screen readers; bots fill it. */}
      <div aria-hidden className="absolute -start-[9999px] top-0 h-px w-px overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      {error && !error.field && (
        <p role="alert" className="rounded-(--store-radius) px-4 py-3 text-sm leading-6" style={{ color: skin.bad, background: `color-mix(in srgb, ${skin.bad} 10%, transparent)` }}>
          {error.message}
        </p>
      )}

      <button type="submit" disabled={pending} className={cn(skin.button, "inline-flex items-center justify-center gap-2")}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {st("ابعت التقييم")}
      </button>
    </form>
  );
}
