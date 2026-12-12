"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { UpdateMemberAccessAction } from "@/actions/team/team.actions";
import { appleButton } from "@/components/saas-page";
import type { MemberPermission, MemberRole } from "@/lib/store/permissions";
import { cn } from "@/lib/utils";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";
import { AccessEditor, toAccessInput, type AccessValue, type BranchOption } from "../../_components/access-editor";

export function MemberAccessForm({
  memberId,
  initial,
  name,
  canRename,
  grantable,
  branches,
  allBranchesAllowed,
}: {
  memberId: string;
  initial: AccessValue & { role: MemberRole };
  name: string;
  canRename: boolean;
  grantable: MemberPermission[] | null;
  branches: BranchOption[];
  allBranchesAllowed: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [access, setAccess] = useState<AccessValue>(initial);
  const [displayName, setDisplayName] = useState(name);

  const dirty =
    JSON.stringify(toAccessInput(access)) !== JSON.stringify(toAccessInput(initial)) || (canRename && displayName.trim() !== name);
  const valid = access.permissions.length > 0 && (access.allBranches || access.branchIds.length > 0);

  function save() {
    startTransition(async () => {
      const result = await UpdateMemberAccessAction(memberId, { access: toAccessInput(access), ...(canRename ? { name: displayName } : {}) });
      if (!result.ok) return void toast.error(trv(result.message));
      toast.success(trv(result.message));
      router.refresh();
    });
  }

  return (
    <div className="space-y-5" dir={tdir()}>
      {canRename && (
        <section className="apple-card overflow-hidden">
          <label className="flex min-h-12 items-center gap-4 px-5 py-2">
            <span className="shrink-0 text-[15px]">{tr("الاسم")}</span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={80}
              className="h-10 min-w-0 flex-1 bg-transparent text-end text-[15px] text-muted-foreground focus-visible:text-foreground focus-visible:outline-none"
            />
          </label>
        </section>
      )}

      <AccessEditor value={access} onChange={setAccess} grantable={grantable} branches={branches} allBranchesAllowed={allBranchesAllowed} />

      {/* Save bar: only when something changed. */}
      <div
        className={cn(
          "apple-glass sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-full px-5 py-2.5 transition-[opacity,transform] duration-300 ease-(--ease-apple)",
          dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
        )}
        aria-hidden={!dirty}
      >
        <p className="text-[13px] text-muted-foreground">{valid ? tr("فيه تغييرات متحفظتش") : tr("اختار صلاحية وفرع على الأقل")}</p>
        <div className="flex items-center gap-2">
          <button type="button" className={cn(appleButton.tinted, "h-9")} disabled={pending} onClick={() => { setAccess(initial); setDisplayName(name); }}>
            {tr("تراجع")}
          </button>
          <button type="button" className={cn(appleButton.filled, "h-9 px-4")} disabled={pending || !valid} onClick={save}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {tr("حفظ")}
          </button>
        </div>
      </div>
    </div>
  );
}
