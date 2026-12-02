"use client";

// Pick one of the store's products by name or SKU — banner destinations and
// the Studio's images and banners share it.

import { useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, Search } from "lucide-react";

import { SearchBannerProductsAction, type BannerProductOption } from "@/actions/admin/banner.actions";
import { appleButton } from "@/components/saas-page";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n/dashboard";

export function ProductPicker({
  storeId,
  value,
  onChange,
  invalid,
}: {
  storeId: string;
  value: BannerProductOption | null;
  onChange: (p: BannerProductOption | null) => void;
  invalid: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<BannerProductOption[] | null>(null);
  const [loading, setLoading] = useState(false);
  const searching = !value;

  useEffect(() => {
    if (!searching) return;
    let alive = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const rows = await SearchBannerProductsAction(storeId, query);
        if (alive) setResults(rows);
      } catch {
        if (alive) setResults([]);
      } finally {
        if (alive) setLoading(false);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [storeId, query, searching]);

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-(--fill-3)/60 p-2.5">
        <div className="relative size-11 shrink-0 overflow-hidden rounded-[10px] bg-muted">
          <Image src={value.image} alt="" fill sizes="40px" className="object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px]">{value.name}</p>
          {!value.isActive && <p className="text-[12px] text-foreground/80">{tr("المنتج ده مخفي — البانر هيودّي على كل المنتجات لحد ما تظهره.")}</p>}
        </div>
        <button type="button" className={cn(appleButton.plain, "mx-0 h-9 px-3")} onClick={() => onChange(null)}>
          {tr("تغيير")}
        </button>
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden rounded-2xl bg-(--fill-3)/60", invalid && "ring-2 ring-(--sys-red)/60")}>
      <div className="relative p-2">
        <Search className="pointer-events-none absolute inset-y-0 start-5 my-auto size-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr("ابحث باسم المنتج أو الـ SKU")}
          className="h-10! bg-popover! ps-9"
          autoFocus
        />
        {loading && <Loader2 className="absolute inset-y-0 end-5 my-auto size-4 animate-spin text-muted-foreground" />}
      </div>
      <ul className="max-h-56 overflow-y-auto px-2 pb-2" role="listbox" aria-label={tr("المنتجات")}>
        {results?.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-muted-foreground">{tr("مفيش منتجات بالاسم ده.")}</li>}
        {results?.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => onChange(p)}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl p-1.5 text-start transition-colors hover:bg-(--fill-3) focus-visible:bg-(--fill-3) focus-visible:outline-none"
            >
              <span className="relative size-9 shrink-0 overflow-hidden rounded-[9px] bg-muted">
                <Image src={p.image} alt="" fill sizes="36px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px]">{p.name}</span>
              {!p.isActive && <span className="shrink-0 text-[12px] text-muted-foreground">{tr("مخفي")}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
