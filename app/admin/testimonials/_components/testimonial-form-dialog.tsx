"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { saveTestimonialAction } from "@/actions/admin/testimonials.actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { compressImage, ONE_MB } from "@/lib/image-compress";
import { uploadImage } from "@/lib/media-upload";
import { QUOTE_MAX } from "@/lib/testimonials/validation";
import { tr, tdir, trv } from "@/lib/i18n/dashboard";

export type TestimonialFormValues = {
  name: string;
  storeName: string;
  storeUrl: string;
  quote: string;
  photoUrl: string;
  published: boolean;
};

const EMPTY: TestimonialFormValues = { name: "", storeName: "", storeUrl: "", quote: "", photoUrl: "", published: true };

/** Add (no `id`) or edit one merchant review. */
export function TestimonialFormDialog({ id, initial, trigger }: { id?: string; initial?: TestimonialFormValues; trigger: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<TestimonialFormValues>(initial ?? EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [saving, startSave] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof TestimonialFormValues>(key: K, value: TestimonialFormValues[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const small = await compressImage(file, { maxBytes: 0.5 * ONE_MB, maxWidth: 480 });
      set("photoUrl", await uploadImage(small, "casho/uploads/testimonials", 5));
    } catch (error) {
      toast.error(trv(error instanceof Error ? error.message : tr("فشل رفع الصورة")));
    } finally {
      setUploading(false);
    }
  }

  const submit = () =>
    startSave(async () => {
      const result = await saveTestimonialAction(id ?? null, form);
      if (!result.success) {
        setErrors(result.fieldErrors ?? {});
        toast.error(trv(result.message));
        return;
      }
      toast.success(trv(result.message));
      setOpen(false);
      if (!id) setForm(EMPTY);
      router.refresh();
    });

  const busy = saving || uploading;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (next) {
          setForm(initial ?? EMPTY);
          setErrors({});
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent dir={tdir()} className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{id ? tr("تعديل الرأي") : tr("رأي جديد")}</DialogTitle>
            <DialogDescription>{tr("كلام تاجر حقيقي عن كاشو، بموافقته. بيظهر في «آراء التجار» في الصفحة الرئيسية.")}</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label={tr("صورة التاجر أو لوجو المتجر")}
              className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border hover:bg-muted/70"
            >
              {uploading ? (
                <Loader2 className="size-5 animate-spin" />
              ) : form.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.photoUrl} alt="" className="size-full object-cover" />
              ) : (
                <ImagePlus className="size-5" strokeWidth={1.6} />
              )}
            </button>
            <div className="min-w-0 text-[13px] text-muted-foreground">
              <p>{tr("صورة التاجر أو لوجو المتجر (اختياري).")}</p>
              {form.photoUrl ? (
                <button type="button" onClick={() => set("photoUrl", "")} className="mt-1 inline-flex items-center gap-1 text-(--sys-red)">
                  <X className="size-3.5" />
                  {tr("شيل الصورة")}
                </button>
              ) : null}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          </div>
          <FieldError message={errors.photoUrl} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tm-name">{tr("اسم التاجر")}</Label>
              <Input id="tm-name" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={60} aria-invalid={!!errors.name} />
              <FieldError message={errors.name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-store">{tr("اسم المتجر")}</Label>
              <Input id="tm-store" value={form.storeName} onChange={(e) => set("storeName", e.target.value)} maxLength={60} aria-invalid={!!errors.storeName} />
              <FieldError message={errors.storeName} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tm-url">{tr("رابط المتجر (اختياري)")}</Label>
            <Input id="tm-url" dir="ltr" value={form.storeUrl} onChange={(e) => set("storeUrl", e.target.value)} placeholder="https://" aria-invalid={!!errors.storeUrl} />
            <FieldError message={errors.storeUrl} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="tm-quote">{tr("كلامه")}</Label>
              <span className="text-[12px] tabular-nums text-muted-foreground">
                {form.quote.length}/{QUOTE_MAX}
              </span>
            </div>
            <Textarea
              id="tm-quote"
              rows={4}
              value={form.quote}
              onChange={(e) => set("quote", e.target.value)}
              maxLength={QUOTE_MAX}
              aria-invalid={!!errors.quote}
            />
            <FieldError message={errors.quote} />
            <p className="text-[13px] text-muted-foreground">{tr("اكتبه زي ما قاله بالظبط، من غير تجميل.")}</p>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5 text-[15px]">
            <span>
              <span className="block font-medium">{tr("ظاهر في الصفحة الرئيسية")}</span>
              <span className="text-[13px] text-muted-foreground">{tr("اقفله لو عايز تجهّزه وتنشره بعدين.")}</span>
            </span>
            <Switch checked={form.published} onCheckedChange={(v) => set("published", v)} />
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={busy}>
              {tr("رجوع")}
            </Button>
            <Button type="submit" disabled={busy}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {id ? tr("احفظ") : tr("أضف الرأي")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-[13px] text-(--sys-red)">{trv(message)}</p>;
}
