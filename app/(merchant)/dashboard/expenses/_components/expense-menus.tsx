"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  DeleteExpenseAction,
  DeleteRecurringExpenseAction,
  SetRecurringExpenseActiveAction,
  type ExpenseResult,
} from "@/actions/expenses/expenses.actions";
import { appleButton, appleMenu } from "@/components/saas-page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";
import { ExpenseFormDialog, type BranchOption, type ExpenseFormValues } from "./expense-form-dialog";

type Common = {
  id: string;
  title: string;
  initial: Partial<ExpenseFormValues>;
  today: string;
  branches: BranchOption[];
  wholeStoreAllowed: boolean;
};

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ExpenseResult>, after?: () => void) =>
    start(async () => {
      const result = await action();
      if (!result.success) {
        toast.error(trv(result.message));
        return;
      }
      if (result.message) toast.success(trv(result.message));
      after?.();
      router.refresh();
    });
  return { pending, run };
}

function ConfirmDelete({
  open,
  onOpenChange,
  title,
  description,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description: string;
  pending: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent dir={tdir()}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{tr("رجوع")}</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            className={appleButton.destructiveFilled}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {tr("امسح")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** «⋯» on an expense row: edit, delete (not for cash taken from a POS drawer). */
export function ExpenseRowMenu({ fromDrawer, ...props }: Common & { fromDrawer: boolean }) {
  const { pending, run } = useRun();
  const [confirm, setConfirm] = useState(false);
  const [editing, setEditing] = useState(false);

  return (
    <>
      <DropdownMenu dir={tdir()} modal={false}>
        <DropdownMenuTrigger className={appleButton.more} aria-label={tr("خيارات «{0}»", props.title)}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={appleMenu}>
          <DropdownMenuItem onSelect={() => setEditing(true)}>
            <Pencil />
            {tr("تعديل")}
          </DropdownMenuItem>
          {!fromDrawer && (
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
              <Trash2 />
              {tr("مسح")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ExpenseFormDialog
        kind="expense"
        id={props.id}
        initial={props.initial}
        today={props.today}
        branches={props.branches}
        wholeStoreAllowed={props.wholeStoreAllowed}
        fromDrawer={fromDrawer}
        open={editing}
        onOpenChange={setEditing}
      />
      <ConfirmDelete
        open={confirm}
        onOpenChange={setConfirm}
        title={tr("مسح «{0}»؟", props.title)}
        description={tr("هيتشال من المصروفات ومن حساب صافي الربح.")}
        pending={pending}
        onConfirm={() => run(() => DeleteExpenseAction(props.id), () => setConfirm(false))}
      />
    </>
  );
}

/** «⋯» on a monthly expense: edit, pause / resume, delete. */
export function RecurringRowMenu({ active, ...props }: Common & { active: boolean }) {
  const { pending, run } = useRun();
  const [confirm, setConfirm] = useState(false);
  const [editing, setEditing] = useState(false);

  return (
    <>
      <DropdownMenu dir={tdir()} modal={false}>
        <DropdownMenuTrigger className={appleButton.more} aria-label={tr("خيارات «{0}»", props.title)}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={appleMenu}>
          <DropdownMenuItem onSelect={() => setEditing(true)}>
            <Pencil />
            {tr("تعديل")}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={pending} onSelect={() => run(() => SetRecurringExpenseActiveAction(props.id, !active))}>
            {active ? <Pause /> : <Play />}
            {active ? tr("وقّفه") : tr("شغّله تاني")}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
            <Trash2 />
            {tr("مسح")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ExpenseFormDialog
        kind="recurring"
        id={props.id}
        initial={props.initial}
        today={props.today}
        branches={props.branches}
        wholeStoreAllowed={props.wholeStoreAllowed}
        open={editing}
        onOpenChange={setEditing}
      />
      <ConfirmDelete
        open={confirm}
        onOpenChange={setConfirm}
        title={tr("مسح «{0}»؟", props.title)}
        description={tr("مش هيتسجّل تاني في الشهور الجاية. الشهور اللي اتسجّلت قبل كده هتفضل في المصروفات.")}
        pending={pending}
        onConfirm={() => run(() => DeleteRecurringExpenseAction(props.id), () => setConfirm(false))}
      />
    </>
  );
}
