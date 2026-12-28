"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Pencil, Quote, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteTestimonialAction, moveTestimonialAction, setTestimonialPublishedAction } from "@/actions/admin/testimonials.actions";
import { StatusText } from "@/components/saas-page";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ActionButton } from "../../_components/action-button";
import { TestimonialFormDialog, type TestimonialFormValues } from "./testimonial-form-dialog";
import { tr, trv } from "@/lib/i18n/dashboard";

export type TestimonialAdminRow = TestimonialFormValues & { id: string };

export function TestimonialRow({ item, first, last }: { item: TestimonialAdminRow; first: boolean; last: boolean }) {
  const router = useRouter();
  const [published, setPublished] = useState(item.published);
  const [pending, start] = useTransition();

  const togglePublished = (next: boolean) =>
    start(async () => {
      setPublished(next);
      const result = await setTestimonialPublishedAction(item.id, next);
      if (!result.success) {
        setPublished(!next);
        toast.error(trv(result.message));
      } else {
        toast.success(trv(result.message));
        router.refresh();
      }
    });

  const move = (direction: "up" | "down") =>
    start(async () => {
      const result = await moveTestimonialAction(item.id, direction);
      if (!result.success) toast.error(trv(result.message));
      else router.refresh();
    });

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 px-4 py-4 md:grid-cols-[auto_minmax(0,1fr)_12rem_auto] md:items-center md:gap-x-6">
      <span className="grid size-12 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border">
        {item.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.photoUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <Quote className="size-5" strokeWidth={1.6} />
        )}
      </span>

      <div className="min-w-0 space-y-0.5">
        <p className="truncate font-semibold">
          {item.name} <span className="font-normal text-muted-foreground">· {item.storeName}</span>
        </p>
        <p className="line-clamp-2 text-[15px] text-muted-foreground">«{item.quote}»</p>
      </div>

      <div className="col-span-2 flex items-center gap-3 md:col-span-1">
        <Switch checked={published} onCheckedChange={togglePublished} disabled={pending} aria-label={tr("ظاهر في الصفحة الرئيسية")} />
        <StatusText tone={published ? "success" : "neutral"}>{published ? tr("ظاهر") : tr("مخفي")}</StatusText>
      </div>

      <div className="col-span-2 flex items-center gap-1 md:col-span-1 md:justify-self-end">
        <Button size="icon" variant="ghost" className="size-8" onClick={() => move("up")} disabled={pending || first} aria-label={tr("لفوق")}>
          <ArrowUp className="size-4" />
        </Button>
        <Button size="icon" variant="ghost" className="size-8" onClick={() => move("down")} disabled={pending || last} aria-label={tr("لتحت")}>
          <ArrowDown className="size-4" />
        </Button>
        <TestimonialFormDialog
          id={item.id}
          initial={item}
          trigger={
            <Button size="sm" variant="ghost">
              <Pencil className="size-3.5" />
              {tr("تعديل")}
            </Button>
          }
        />
        <ActionButton
          action={deleteTestimonialAction.bind(null, item.id)}
          variant="ghost"
          className="text-(--sys-red) hover:text-(--sys-red)"
          confirm={{
            title: tr("مسح رأي «{0}»؟", item.name),
            description: tr("هيختفي من الصفحة الرئيسية."),
            confirmLabel: tr("امسح"),
            destructive: true,
          }}
        >
          <Trash2 className="size-3.5" />
          {tr("مسح")}
        </ActionButton>
      </div>
    </li>
  );
}
