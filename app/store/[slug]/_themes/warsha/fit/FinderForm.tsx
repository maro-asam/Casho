"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ScanSearch } from "lucide-react";

import { foldName, rideParam, type FitFacet, type Ride } from "@/lib/products/fitment";
import { storeHref } from "../../shared/store-path";
import { btn } from "../ui";
import { useRide } from "./use-ride";
import { st } from "@/lib/i18n/storefront";

const find = <T,>(list: T[], name: (x: T) => string, value: string) => list.find((x) => foldName(name(x)) === foldName(value));

/** Make → model → year, from what the store's products really fit. Only the
 *  make is needed; the year appears for models that have years. Submitting
 *  saves the model in this browser and opens the products that fit it. */
export default function FinderForm({ storeSlug, facets, onDone }: { storeSlug: string; facets: FitFacet[]; onDone?: () => void }) {
  const router = useRouter();
  const id = useId();
  const { ride, save } = useRide(storeSlug);
  // Untouched, the fields follow the saved model (read after hydration).
  const [draft, setDraft] = useState<Ride | null>(null);
  const cur = draft ?? ride ?? { make: "", model: "", year: null };

  const make = find(facets, (f) => f.make, cur.make);
  const model = make && find(make.models, (m) => m.name, cur.model);
  const year = model?.years.includes(cur.year ?? 0) ? cur.year : null;
  const anyYears = facets.some((f) => f.models.some((m) => m.years.length > 0));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!make) return;
    const next: Ride = { make: make.make, model: model?.name ?? "", year };
    save(next);
    onDone?.();
    router.push(storeHref(storeSlug, `/products?fit=${encodeURIComponent(rideParam(next))}`));
  };

  const field = (n: number, key: string, label: string, value: string, disabled: boolean, options: string[], onChange: (v: string) => void) => (
    <div className="ws-find-field" data-set={value ? "" : undefined}>
      <label htmlFor={`${id}-${key}`}>
        <span aria-hidden className="ws-find-n">
          {n}
        </span>
        {label}
      </label>
      <select id={`${id}-${key}`} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        <option value="">{st("اختار {0}", label)}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <form onSubmit={submit} className="ws-find" data-years={anyYears || undefined}>
      {field(1, "make", st("الماركة"), make?.make ?? "", false, facets.map((f) => f.make), (v) => setDraft({ make: v, model: "", year: null }))}
      {field(2, "model", st("الموديل"), model?.name ?? "", !make || make.models.length === 0, make?.models.map((m) => m.name) ?? [], (v) => setDraft({ make: make!.make, model: v, year: null }))}
      {anyYears && field(3, "year", st("السنة"), year ? String(year) : "", !model || model.years.length === 0, model?.years.map(String) ?? [], (v) => setDraft({ make: make!.make, model: model!.name, year: Number(v) || null }))}
      <button type="submit" disabled={!make} className={btn({ className: "ws-find-go" })}>
        <ScanSearch aria-hidden />
        {st("اعرض اللي يناسبني")}
      </button>
    </form>
  );
}
