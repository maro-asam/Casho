"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleOff } from "lucide-react";
import { toast } from "sonner";

import { UpdateSupplierAction } from "@/actions/inventory/suppliers.actions";
import { appleButton } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";

/** Deactivating keeps the supplier and its orders; it only stops being offered for new ones. */
export function SupplierStatusButton({ supplierId, isActive }: { supplierId: string; isActive: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      try {
        await UpdateSupplierAction(supplierId, { isActive: !isActive });
        toast.success(
          isActive ? tr("المورد اتعطّل، ومش هيظهر في طلبات الشراء الجديدة") : tr("المورد اتفعّل، وتقدر تعمل له طلبات شراء"),
        );
        router.refresh();
      } catch {
        toast.error(tr("حدث خطأ"));
      }
    });
  }

  return (
    <button type="button" className={isActive ? appleButton.gray : appleButton.filled} onClick={toggle} disabled={isPending}>
      {isActive ? <CircleOff className="size-4" /> : <CircleCheck className="size-4" />}
      {isActive ? tr("تعطيل") : tr("تفعيل")}
    </button>
  );
}
