"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { Loader2, Minus, Package, Plus, Search, X } from "lucide-react";

import { CreateTransferAction, GetBranchStockForTransferAction } from "@/actions/inventory/transfers.actions";
import { Card, appleButton } from "@/components/saas-page";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { lazyIntl, tdir, tr, trv } from "@/lib/i18n/dashboard";

const nf = lazyIntl.number();
const MAX_LINES = 100;

type Branch = { id: string; name: string; isDefault: boolean };
type StockRow = { id: string; name: string; image: string; sku: string | null; available: number };
type Line = StockRow & { quantity: number };

const field = "h-11 rounded-[12px] border-0 bg-(--fill-3) text-[15px] shadow-none focus-visible:ring-2 focus-visible:ring-ring";

export function NewTransferForm({ from, to, isOwner }: { from: Branch[]; to: Branch[]; isOwner: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [fromBranchId, setFromBranchId] = useState(from.length === 1 ? from[0].id : "");
  const [toBranchId, setToBranchId] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StockRow[]>([]);
  const [searching, setSearching] = useState(false);
  const [notes, setNotes] = useState("");
  const [reference, setReference] = useState("");
  const [approveNow, setApproveNow] = useState(true);
  const [receiveNow, setReceiveNow] = useState(false);

  // Search the source branch's own stock (what it can actually send).
  useEffect(() => {
    if (!fromBranchId) return;
    let live = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const rows = await GetBranchStockForTransferAction(fromBranchId, query);
        if (live) setResults(rows);
      } catch {
        if (live) setResults([]);
      } finally {
        if (live) setSearching(false);
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [fromBranchId, query]);

  function pickFrom(id: string) {
    setFromBranchId(id);
    // Quantities were checked against the old branch.
    setLines([]);
    if (toBranchId === id) setToBranchId("");
  }

  function add(row: StockRow) {
    if (lines.some((l) => l.id === row.id)) return;
    if (lines.length >= MAX_LINES) return toast.error(tr("أقصى عدد في التحويل الواحد {0} صنف", nf.format(MAX_LINES)));
    setLines((prev) => [...prev, { ...row, quantity: 1 }]);
  }

  function setQuantity(id: string, value: number) {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, quantity: Math.min(l.available, Math.max(1, Math.floor(value) || 1)) } : l)));
  }

  const units = lines.reduce((n, l) => n + l.quantity, 0);
  const destinations = to.filter((b) => b.id !== fromBranchId);
  const ready = fromBranchId && toBranchId && lines.length > 0;
  const executes = isOwner && approveNow;

  function submit() {
    if (!fromBranchId) return toast.error(tr("اختار الفرع اللي هيبعت"));
    if (!toBranchId) return toast.error(tr("اختار الفرع اللي هيستلم"));
    if (!lines.length) return toast.error(tr("ضيف منتج واحد على الأقل"));
    startTransition(async () => {
      const result = await CreateTransferAction({
        fromBranchId,
        toBranchId,
        notes: notes.trim() || undefined,
        reference: reference.trim() || undefined,
        items: lines.map((l) => ({ productId: l.id, requestedQuantity: l.quantity })),
        approveNow: executes,
        receiveNow: executes && receiveNow,
      });
      if (!result.ok) {
        toast.error(trv(result.message));
        return;
      }
      toast.success(
        executes ? (receiveNow ? tr("اتنقلت البضاعة واتسلّمت") : tr("البضاعة خرجت وفي الطريق")) : tr("اتبعت طلب التحويل لصاحب المتجر"),
      );
      router.push(`/inventory/transfers/${result.id}`);
    });
  }

  const shown = results.filter((r) => !lines.some((l) => l.id === r.id));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3" dir={tdir()}>
      <div className="space-y-5 lg:col-span-2">
        <Card title={tr("من وإلى")} subtitle={tr("الفرع اللي هيبعت لازم يكون من فروعك")}>
          <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-[13px] text-muted-foreground">{tr("من فرع")}</span>
              <Select value={fromBranchId} onValueChange={pickFrom} dir={tdir()}>
                <SelectTrigger className={cn(field, "w-full")}>
                  <SelectValue placeholder={tr("الفرع اللي هيبعت")} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {from.map((b) => (
                    <SelectItem key={b.id} value={b.id} className="h-9 rounded-lg text-[15px]">
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-[13px] text-muted-foreground">{tr("إلى فرع")}</span>
              <Select value={toBranchId} onValueChange={setToBranchId} dir={tdir()} disabled={!fromBranchId}>
                <SelectTrigger className={cn(field, "w-full")}>
                  <SelectValue placeholder={tr("الفرع اللي هيستلم")} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {destinations.map((b) => (
                    <SelectItem key={b.id} value={b.id} className="h-9 rounded-lg text-[15px]">
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
        </Card>

        <Card
          title={tr("المنتجات")}
          subtitle={
            lines.length
              ? tr("{0} قطعة في {1} صنف", nf.format(units), nf.format(lines.length))
              : tr("دوّر في مخزون الفرع اللي هيبعت وضيف اللي محتاجه")
          }
        >
          {!fromBranchId ? (
            <p className="px-5 pb-6 text-[15px] text-muted-foreground">{tr("اختار الفرع اللي هيبعت الأول عشان نعرضلك مخزونه.")}</p>
          ) : (
            <>
              {lines.length > 0 && (
                <ul className="apple-rows border-b-[0.5px] border-border [--row-inset:76px]">
                  {lines.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 px-5 py-2.5">
                      <Thumb src={l.image} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] leading-5">{l.name}</p>
                        <p className="text-[13px] text-muted-foreground tabular-nums">{tr("متاح {0}", nf.format(l.available))}</p>
                      </div>
                      <div className="flex items-center gap-1 rounded-full bg-muted p-1">
                        <button
                          type="button"
                          aria-label={tr("أقل")}
                          className="grid size-7 place-items-center rounded-full text-primary hover:bg-card disabled:text-(--label-3)"
                          onClick={() => setQuantity(l.id, l.quantity - 1)}
                          disabled={l.quantity <= 1}
                        >
                          <Minus className="size-3.5" strokeWidth={2.6} />
                        </button>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={l.available}
                          value={l.quantity}
                          aria-label={tr("الكمية من {0}", l.name)}
                          onChange={(e) => setQuantity(l.id, Number(e.target.value))}
                          className="h-7 w-12 bg-transparent text-center text-[15px] tabular-nums [appearance:textfield] focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          aria-label={tr("أكتر")}
                          className="grid size-7 place-items-center rounded-full text-primary hover:bg-card disabled:text-(--label-3)"
                          onClick={() => setQuantity(l.id, l.quantity + 1)}
                          disabled={l.quantity >= l.available}
                        >
                          <Plus className="size-3.5" strokeWidth={2.6} />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={tr("شيل {0}", l.name)}
                        className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                        onClick={() => setLines((prev) => prev.filter((x) => x.id !== l.id))}
                      >
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="space-y-2 p-4 sm:px-5">
                <div className="relative">
                  <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={tr("ابحث بالاسم أو SKU")}
                    className={cn(field, "ps-9")}
                  />
                  {searching && <Loader2 className="absolute end-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
                </div>
                {shown.length > 0 ? (
                  <ul className="max-h-72 overflow-y-auto rounded-xl bg-muted/60">
                    {shown.map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => add(r)}
                          className="flex w-full items-center gap-3 px-3 py-2 text-start transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                        >
                          <Thumb src={r.image} small />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px]">{r.name}</span>
                            <span className="block text-[13px] text-muted-foreground tabular-nums">{tr("متاح {0}", nf.format(r.available))}</span>
                          </span>
                          <Plus className="size-4 text-primary" strokeWidth={2.4} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  !searching && (
                    <p className="px-1 text-[13px] text-muted-foreground">
                      {query ? tr("مفيش منتج بالاسم ده في مخزون الفرع.") : tr("مفيش منتجات تانية في مخزون الفرع ده.")}
                    </p>
                  )
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="space-y-5">
        <Card title={tr("ملاحظات")}>
          <div className="space-y-3 px-5 pb-5">
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              maxLength={80}
              placeholder={tr("رقم مرجعي (اختياري)")}
              className={field}
            />
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder={isOwner ? tr("ملاحظة للفرع (اختياري)") : tr("ليه محتاج التحويل ده؟ (اختياري)")}
              className="rounded-[12px] border-0 bg-(--fill-3) text-[15px] shadow-none"
            />
          </div>
        </Card>

        {isOwner && (
          <Card title={tr("التنفيذ")}>
            <div className="space-y-2 px-5 pb-5">
              <label className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3 text-[15px]">
                <span>
                  {tr("نفّذه دلوقتي")}
                  <span className="block text-[13px] text-muted-foreground">{tr("الكميات تتخصم من الفرع اللي هيبعت على طول.")}</span>
                </span>
                <Switch checked={approveNow} onCheckedChange={setApproveNow} />
              </label>
              {approveNow && (
                <label className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3 text-[15px]">
                  <span>
                    {tr("البضاعة وصلت خلاص")}
                    <span className="block text-[13px] text-muted-foreground">{tr("تتضاف للفرع التاني من غير خطوة استلام.")}</span>
                  </span>
                  <Switch checked={receiveNow} onCheckedChange={setReceiveNow} />
                </label>
              )}
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-2">
          <button type="button" className={cn(appleButton.filled, "w-full")} onClick={submit} disabled={pending || !ready}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {executes ? tr("نفّذ التحويل") : tr("ابعت طلب التحويل")}
          </button>
          {!executes && (
            <p className="px-2 text-center text-[13px] text-muted-foreground">
              {isOwner ? tr("هيفضل مستني موافقتك من صفحة التحويل.") : tr("صاحب المتجر هيوصله إشعار يوافق أو يرفض.")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Thumb({ src, small }: { src: string; small?: boolean }) {
  return (
    <span className={cn("relative shrink-0 overflow-hidden rounded-[10px] bg-muted", small ? "size-9" : "size-11")}>
      {src ? (
        <Image src={src} alt="" fill sizes="44px" className="object-cover" />
      ) : (
        <Package className="absolute inset-0 m-auto size-4 text-(--label-3)" strokeWidth={1.6} />
      )}
    </span>
  );
}
