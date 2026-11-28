"use client";

import { useTransition } from "react";
import { Check, Store, Users } from "lucide-react";
import { toast } from "sonner";

import { SwitchStoreAction } from "@/actions/store/workspace.actions";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { tr } from "@/lib/i18n/dashboard";

export type Workspace = { id: string; name: string; isOwner: boolean; current: boolean };

/** "المتاجر" in the account menu: the user's own store and the stores they're on the team of. */
export function WorkspaceItems({ workspaces }: { workspaces: Workspace[] }) {
  const [switching, startSwitch] = useTransition();
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="pb-1 text-xs font-normal text-muted-foreground">{tr("المتاجر")}</DropdownMenuLabel>
      <div className="max-h-64 overflow-y-auto">
        {workspaces.map((w) => (
          <DropdownMenuItem
            key={w.id}
            disabled={switching}
            onSelect={(e) => {
              if (w.current) return;
              e.preventDefault();
              startSwitch(async () => {
                try {
                  await SwitchStoreAction(w.id);
                  // A full load: every server component and poll picks up the other store.
                  window.location.assign("/dashboard");
                } catch {
                  toast.error(tr("مقدرناش نفتح المتجر ده"));
                }
              });
            }}
          >
            {w.isOwner ? <Store /> : <Users />}
            <span className="min-w-0 flex-1 truncate">{w.name}</span>
            {!w.isOwner && <span className="text-[11px] text-muted-foreground">{tr("فريق")}</span>}
            {w.current && <Check className="text-(--sys-blue)" />}
          </DropdownMenuItem>
        ))}
      </div>
    </>
  );
}
