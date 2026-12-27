"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Trash2 } from "lucide-react";
import { CreateAdjustmentAction } from "@/actions/inventory/adjustments.actions";
import { AdjustmentReason } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { tr } from "@/lib/i18n/dashboard";

const REASONS: { value: AdjustmentReason; label: string }[] = [
  { value: "COUNT_CORRECTION", get label() { return tr("تصحيح جرد"); } },
  { value: "DAMAGE", get label() { return tr("تلف"); } },
  { value: "THEFT", get label() { return tr("سرقة"); } },
  { value: "EXPIRY", get label() { return tr("انتهاء صلاحية"); } },
  { value: "LOSS", get label() { return tr("ضياع"); } },
  { value: "FOUND", get label() { return tr("عثر عليه"); } },
  { value: "OTHER", get label() { return tr("أخرى"); } },
];

type Product = {
  id: string;
  name: string;
  image: string;
  sku: string | null;
  stock: number;
};

type Branch = {
  id: string;
  name: string;
  isDefault: boolean;
};

type AdjustmentRow = {
  productId: string;
  name: string;
  image: string;
  currentStock: number;
  newQuantity: number;
};

export function NewAdjustmentForm({
  branches,
  products,
  branchStock,
}: {
  branches: Branch[];
  products: Product[];
  /** productId → branchId → quantity on that branch's shelf. */
  branchStock: Record<string, Record<string, number>>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [reason, setReason] = useState<AdjustmentReason | "">("");
  // Counts are per branch; the main branch is preselected.
  const [branchId, setBranchId] = useState(branches.find((b) => b.isDefault)?.id ?? branches[0]?.id ?? "");
  const shelf = (productId: string) => branchStock[productId]?.[branchId] ?? 0;
  const [notes, setNotes] = useState("");
  const [reference, setReference] = useState("");
  const [rows, setRows] = useState<AdjustmentRow[]>([]);
  const [search, setSearch] = useState("");

  const filtered = products.filter(
    (p) =>
      !rows.find((r) => r.productId === p.id) &&
      (p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku?.toLowerCase().includes(search.toLowerCase())),
  );

  function addProduct(product: Product) {
    setRows((prev) => [
      ...prev,
      {
        productId: product.id,
        name: product.name,
        image: product.image,
        currentStock: shelf(product.id),
        newQuantity: shelf(product.id),
      },
    ]);
    setSearch("");
  }

  function updateQuantity(productId: string, value: number) {
    setRows((prev) =>
      prev.map((r) => (r.productId === productId ? { ...r, newQuantity: Math.max(0, value) } : r)),
    );
  }

  function removeRow(productId: string) {
    setRows((prev) => prev.filter((r) => r.productId !== productId));
  }

  function handleSubmit() {
    if (!reason) return toast.error(tr("يجب اختيار سبب التسوية"));
    if (!rows.length) return toast.error(tr("يجب إضافة منتج واحد على الأقل"));

    startTransition(async () => {
      try {
        await CreateAdjustmentAction({
          reason: reason as AdjustmentReason,
          branchId: branchId && branchId !== "none" ? branchId : undefined,
          notes: notes || undefined,
          reference: reference || undefined,
          items: rows.map((r) => ({ productId: r.productId, newQuantity: r.newQuantity })),
        });
        toast.success(tr("تم حفظ التسوية بنجاح"));
        router.push("/dashboard/inventory/adjustments");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : tr("حدث خطأ"));
      }
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header fields */}
      <div className="apple-card p-5">
        <h2 className="mb-4 font-semibold">{tr("بيانات التسوية")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{tr("سبب التسوية *")}</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as AdjustmentReason)}>
              <SelectTrigger>
                <SelectValue placeholder={tr("اختر السبب")} />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {branches.length > 0 && (
            <div className="space-y-1.5">
              <Label>{tr("الفرع")}</Label>
              <Select
                value={branchId}
                onValueChange={(next) => {
                  setBranchId(next);
                  // Re-read the counts for the newly picked branch.
                  setRows((prev) =>
                    prev.map((r) => {
                      const q = branchStock[r.productId]?.[next] ?? 0;
                      return { ...r, currentStock: q, newQuantity: q };
                    }),
                  );
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={tr("الفرع")} />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} {b.isDefault && tr("(افتراضي)")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{tr("رقم المرجع")}</Label>
            <Input
              placeholder={tr("مثال: ADJ-001")}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>{tr("ملاحظات")}</Label>
            <Textarea
              placeholder={tr("أي تفاصيل إضافية...")}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Product rows */}
      <div className="apple-card">
        <div className="px-5 pt-5 pb-3">
          <h2 className="font-semibold">{tr("المنتجات")}</h2>
          <div className="relative mt-3">
            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="ps-9"
              placeholder={tr("ابحث عن منتج للإضافة...")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {search && (
            <div className="mt-2 max-h-56 overflow-y-auto rounded-[14px] bg-popover shadow-[0_10px_40px_rgba(0,0,0,0.14),0_0_0_0.5px_var(--border)]">
              {filtered.slice(0, 10).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="flex w-full items-center gap-3 px-3 py-2 text-start text-[15px] hover:bg-accent"
                  onClick={() => addProduct(p)}
                >
                  <img src={p.image} className="size-8 rounded-[8px] object-cover" alt={p.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {tr("مخزون: {0} {1}", p.stock, p.sku && `· ${p.sku}`)}
                    </p>
                  </div>
                  <Plus className="size-4 text-primary" />
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="px-3 py-2 text-[15px] text-muted-foreground">{tr("لا توجد نتائج")}</p>
              )}
            </div>
          )}
        </div>

        {rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-[15px] text-muted-foreground">
            {tr("ابحث عن منتج وأضفه للتسوية")}
          </p>
        ) : (
          <div className="divide-y divide-border overflow-x-auto">
            <div className="grid min-w-[560px] grid-cols-[1fr_100px_100px_100px_40px] items-center gap-3 border-b border-border px-5 py-2 text-[13px] text-muted-foreground font-medium">
              <span>{tr("المنتج")}</span>
              <span className="text-center">{tr("المخزون الحالي")}</span>
              <span className="text-center">{tr("الكمية الجديدة")}</span>
              <span className="text-center">{tr("الفرق")}</span>
              <span />
            </div>
            {rows.map((row) => {
              const diff = row.newQuantity - row.currentStock;
              return (
                <div
                  key={row.productId}
                  className="grid min-w-[560px] grid-cols-[1fr_100px_100px_100px_40px] items-center gap-3 px-5 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <img src={row.image} alt={row.name} className="size-9 rounded-[8px] object-cover" />
                    <span className="truncate text-[15px] font-medium">{row.name}</span>
                  </div>
                  <p className="text-center text-[15px] tabular-nums text-muted-foreground">
                    {row.currentStock}
                  </p>
                  <Input
                    type="number"
                    min="0"
                    className="h-8 text-center"
                    value={row.newQuantity}
                    onChange={(e) => updateQuantity(row.productId, parseInt(e.target.value) || 0)}
                  />
                  <p
                    className={`text-center text-[15px] font-semibold tabular-nums ${diff > 0 ? "text-(--sys-green)" : diff < 0 ? "text-(--sys-red)" : "text-muted-foreground"}`}
                  >
                    {diff > 0 ? "+" : ""}
                    {diff}
                  </p>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => removeRow(row.productId)}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <Button onClick={handleSubmit} disabled={isPending || !rows.length || !reason}>
          {isPending ? tr("جاري الحفظ...") : tr("حفظ التسوية")}
        </Button>
        <Button variant="outline" onClick={() => router.back()}>
          {tr("إلغاء")}
        </Button>
      </div>
    </div>
  );
}
