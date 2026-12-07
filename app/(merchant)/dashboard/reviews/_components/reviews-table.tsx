import Image from "next/image";
import Link from "next/link";
import type { ProductReviewSource, ProductReviewStatus } from "@prisma/client";
import { BadgeCheck, ImageIcon, Phone, ShoppingBag } from "lucide-react";

import { Tag } from "@/components/saas-page";
import { ModerateButtons } from "./review-moderation";
import { ReviewRowActions } from "./review-row-actions";
import { reviewStatusMeta } from "./review-meta";
import { Stars } from "./stars";
import { lazyIntl, tr } from "@/lib/i18n/dashboard";

export type ReviewRow = {
  id: string;
  customerName: string;
  rating: number;
  title: string | null;
  content: string;
  verifiedPurchase: boolean;
  reviewDate: Date;
  status: ProductReviewStatus;
  source: ProductReviewSource;
  customerPhone: string | null;
  /** A customer review whose phone matches a real order of this product, placed before it. */
  matchedOrder: { id: string; number: string; fullName: string } | null;
  product: { id: string; name: string; slug: string; image: string | null };
};

const dateFormat = lazyIntl.date({ timeZone: "Africa/Cairo", day: "numeric", month: "short", year: "numeric" });

type Props = {
  reviews: ReviewRow[];
  /** The store's public address (custom domain once live), no trailing slash. */
  storeUrl: string;
  editHref: (id: string) => string;
};

/** App Store–style review cards: title, stars · date · name, the review, then its product. */
export function ReviewsTable({ reviews, storeUrl, editHref }: Props) {
  return (
    <ul className="grid gap-3 p-3 sm:p-4 lg:grid-cols-2">
      {reviews.map((r) => {
        // A shopper's own words can't be edited, so their card opens nothing.
        const editable = r.source === "MERCHANT";
        const status = reviewStatusMeta(r.status);
        const heading = r.title || <span className="text-muted-foreground">{tr("بدون عنوان")}</span>;
        return (
          // The edit link stretches over the card; product link, buttons and menu sit above it (z-10).
          <li
            key={r.id}
            className={
              r.status === "PENDING"
                ? "relative flex flex-col rounded-[16px] bg-(--sys-orange)/8 p-4 ring-1 ring-(--sys-orange)/25 ring-inset"
                : "relative flex flex-col rounded-[16px] bg-(--fill-3)/55 p-4 transition-colors hover:bg-(--fill-3)/80"
            }
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                {r.status !== "APPROVED" && <Tag tone={status.tone}>{status.label}</Tag>}
                {editable ? (
                  <Link
                    href={editHref(r.id)}
                    scroll={false}
                    className="block truncate text-[17px] leading-[22px] font-semibold after:absolute after:inset-0 after:rounded-[16px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    {heading}
                  </Link>
                ) : (
                  r.title && <p className="truncate text-[17px] leading-[22px] font-semibold">{heading}</p>
                )}
                <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted-foreground">
                  <Stars rating={r.rating} />
                  <span>{dateFormat.format(r.reviewDate)}</span>
                  <span aria-hidden>·</span>
                  <span className="max-w-40 truncate font-medium text-foreground/80">{r.customerName}</span>
                  {r.source === "CUSTOMER" && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{tr("كتبها العميل")}</span>
                    </>
                  )}
                </p>
              </div>
              <ReviewRowActions
                reviewId={r.id}
                customerName={r.customerName}
                status={r.status}
                editHref={editable ? editHref(r.id) : null}
                productUrl={`${storeUrl}/products/${r.product.slug}`}
              />
            </div>

            <p className="mt-2.5 line-clamp-4 flex-1 whitespace-pre-line text-[15px] leading-[22px] text-foreground/85">{r.content}</p>

            {r.source === "CUSTOMER" && (r.customerPhone || r.matchedOrder) && (
              <div className="relative z-10 mt-3 space-y-1 text-[13px] text-muted-foreground">
                {r.customerPhone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="size-3.5 shrink-0" />
                    <a href={`tel:${r.customerPhone}`} dir="ltr" className="tabular-nums hover:text-foreground">
                      {r.customerPhone}
                    </a>
                  </p>
                )}
                {r.matchedOrder && !r.verifiedPurchase && (
                  <p className="flex items-start gap-1.5">
                    <ShoppingBag className="mt-0.5 size-3.5 shrink-0 text-(--sys-green)" />
                    <span>
                      {tr("الرقم ده عليه طلب")}{" "}
                      <Link href={`/orders/${r.matchedOrder.id}`} className="font-mono text-foreground hover:underline" dir="ltr">
                        {r.matchedOrder.number}
                      </Link>{" "}
                      {tr("باسم {0} فيه المنتج ده", r.matchedOrder.fullName)}
                      {r.status !== "APPROVED" && ` — ${tr("هتظهر \"مشتري موثق\" لما توافق.")}`}
                    </span>
                  </p>
                )}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/reviews?product=${r.product.id}`}
                className="relative z-10 flex min-w-0 items-center gap-2 rounded-full py-0.5 pe-2 text-[13px] text-muted-foreground hover:text-foreground"
              >
                <span className="relative size-6 shrink-0 overflow-hidden rounded-[6px] bg-card">
                  {r.product.image ? (
                    <Image src={r.product.image} alt="" fill sizes="24px" className="object-cover" />
                  ) : (
                    <ImageIcon className="absolute inset-0 m-auto size-3 text-muted-foreground/60" />
                  )}
                </span>
                <span className="truncate">{r.product.name}</span>
              </Link>
              {r.verifiedPurchase && (
                <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-(--sys-green)">
                  <BadgeCheck className="size-3.5" />
                  {tr("مشتري موثق")}
                </span>
              )}
            </div>

            {r.status === "PENDING" && <ModerateButtons reviewId={r.id} className="mt-4 border-t-[0.5px] border-(--sys-orange)/25 pt-3" />}
          </li>
        );
      })}
    </ul>
  );
}
