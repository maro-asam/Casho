import Link from "next/link";
import { Store } from "lucide-react";

import { buildStoreUrl } from "@/helpers/BuildStoreURL";
import { NibIcon } from "./icons";
import { cn } from "@/lib/utils";
import type { StoreClosedProps } from "../types";
import { StorePauseDetails, closedDescription } from "../shared/pause/StorePauseDetails";
import { Empty, Wrap, btn } from "./ui";
import { st } from "@/lib/i18n/storefront";

export function MarsamStoreClosed({ storeSlug, pause }: StoreClosedProps) {
  return (
    <Wrap className="py-16 sm:py-24">
      <Empty
        icon={<Store />}
        title={st("المتجر مقفول مؤقتًا")}
        description={closedDescription(pause)}
        action={pause && storeSlug ? <StorePauseDetails storeSlug={storeSlug} pause={pause} /> : undefined}
        className="mx-auto max-w-xl"
      />
    </Wrap>
  );
}

export function MarsamNotFound({ storeSlug }: { storeSlug?: string }) {
  const home = storeSlug ? buildStoreUrl(storeSlug) : "/";
  return (
    <Wrap className="flex flex-col items-center py-20 text-center sm:py-28">
      <span className="ms-empty-icon">
        <NibIcon />
      </span>
      <h1 className="ms-h1 mt-6">{st("الصفحة دي مش موجودة")}</h1>
      <hr className="ms-rule mt-5 w-24" />
      <p className="mt-5 max-w-md text-[0.9375rem] leading-7 text-(--ms-ink-2)">{st("ممكن يكون الرابط غلط، أو المنتج اتشال من المتجر. جرّب تدوّر عليه من البحث.")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={home} className={btn({ size: "lg" })}>
          {st("الرجوع للرئيسية")}
        </Link>
        {storeSlug && (
          <Link href={buildStoreUrl(storeSlug, "/products")} className={btn({ size: "lg", variant: "outline" })}>
            {st("كل المنتجات")}
          </Link>
        )}
      </div>
    </Wrap>
  );
}

// ─── Skeletons ──────────────────────────────────────────────────────────────

const S = "ms-skel";

function CardSkel() {
  return (
    <div className="flex flex-col items-center">
      <div className={cn(S, "w-full")} style={{ aspectRatio: "var(--store-img-ratio, 1 / 1)" }} />
      <div className={cn(S, "mt-4 h-2.5 w-1/4")} />
      <div className={cn(S, "mt-2.5 h-4 w-3/4")} />
      <div className={cn(S, "mt-2.5 h-3.5 w-1/3")} />
    </div>
  );
}

export function GridSkel({ count = 8, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("ms-pgrid", className)} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkel key={i} />
      ))}
    </div>
  );
}

function HeadSkel() {
  return (
    <div className="flex flex-col items-center gap-3 py-12">
      <div className={cn(S, "h-3 w-20")} />
      <div className={cn(S, "h-10 w-64 max-w-full")} />
      <div className={cn(S, "h-2 w-24")} />
    </div>
  );
}

export function MarsamHomeSkeleton() {
  return (
    <div role="status" aria-label={st("جاري التحميل")}>
      <div className={cn(S, "h-[70svh] w-full !rounded-none")} />
      <Wrap>
        <HeadSkel />
        <div className="flex justify-center gap-6 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex shrink-0 flex-col items-center gap-3">
              <div className={cn(S, "size-24 !rounded-full sm:size-32")} />
              <div className={cn(S, "h-3 w-16")} />
            </div>
          ))}
        </div>
        <HeadSkel />
        <GridSkel count={4} />
      </Wrap>
    </div>
  );
}

export function MarsamListingSkeleton() {
  return (
    <Wrap role="status" aria-label={st("جاري التحميل")} className="pb-10">
      <HeadSkel />
      <div className="mb-6 flex justify-center gap-6 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={cn(S, "h-4 w-16 shrink-0")} />
        ))}
      </div>
      <div className={cn(S, "mb-8 h-12")} />
      <GridSkel count={8} />
    </Wrap>
  );
}

export function MarsamProductSkeleton() {
  return (
    <Wrap role="status" aria-label={st("جاري التحميل")} className="pb-10">
      <div className={cn(S, "my-5 h-3.5 w-52")} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14">
        <div className={cn(S, "w-full")} style={{ aspectRatio: "var(--store-img-ratio, 1 / 1)" }} />
        <div className="pt-2">
          <div className={cn(S, "h-3 w-24")} />
          <div className={cn(S, "mt-4 h-10 w-11/12")} />
          <div className={cn(S, "mt-4 h-8 w-40")} />
          <div className={cn(S, "mt-10 h-2 w-24")} />
          <div className="mt-10 flex gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={cn(S, "size-10 !rounded-full")} />
            ))}
          </div>
          <div className={cn(S, "mt-10 h-13 w-full")} />
          <div className={cn(S, "mt-3 h-13 w-full")} />
        </div>
      </div>
    </Wrap>
  );
}

export function MarsamPageSkeleton() {
  return (
    <Wrap role="status" aria-label={st("جاري التحميل")} className="pb-10">
      <HeadSkel />
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={cn(S, "h-28")} />
          ))}
        </div>
        <div className={cn(S, "h-96")} />
      </div>
    </Wrap>
  );
}

export function MarsamCategoriesSkeleton() {
  return (
    <Wrap role="status" aria-label={st("جاري التحميل")} className="pb-10">
      <HeadSkel />
      <div className="ms-catgrid">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-3">
            <div className={cn(S, "aspect-square !rounded-full w-full")} />
            <div className={cn(S, "h-4 w-2/3")} />
          </div>
        ))}
      </div>
    </Wrap>
  );
}

export function MarsamGridPageSkeleton() {
  return (
    <Wrap role="status" aria-label={st("جاري التحميل")} className="pb-10">
      <HeadSkel />
      <GridSkel count={8} />
    </Wrap>
  );
}
