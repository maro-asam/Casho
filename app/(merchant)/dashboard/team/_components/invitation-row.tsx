"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Loader2, X } from "lucide-react";

import { CancelTeamInvitationAction } from "@/actions/team/team.actions";
import { tr, trv } from "@/lib/i18n/dashboard";

export function InvitationRow({ id, email, roleLabel, expiresLabel, url }: { id: string; email: string; roleLabel: string; expiresLabel: string; url: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <li className="flex items-center gap-2 px-5 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px]" dir="ltr">
          {email}
        </p>
        <p className="truncate text-[13px] text-muted-foreground">
          {roleLabel} · {expiresLabel}
        </p>
      </div>
      <button
        type="button"
        aria-label={tr("نسخ لينك الدعوة")}
        className="apple-press grid size-8 place-items-center rounded-full bg-muted text-primary hover:bg-muted/70"
        onClick={() =>
          navigator.clipboard
            ?.writeText(url)
            .then(() => toast.success(tr("اتنسخ لينك الدعوة")))
            .catch(() => toast.error(tr("مقدرناش ننسخ")))
        }
      >
        <Copy className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={tr("إلغاء الدعوة")}
        disabled={pending}
        className="apple-press grid size-8 place-items-center rounded-full bg-muted text-(--sys-red) hover:bg-muted/70"
        onClick={() =>
          startTransition(async () => {
            const result = await CancelTeamInvitationAction(id);
            if (!result.ok) return void toast.error(trv(result.message));
            toast.success(trv(result.message));
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
      </button>
    </li>
  );
}
