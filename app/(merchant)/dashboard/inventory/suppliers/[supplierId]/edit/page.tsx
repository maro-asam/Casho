import { notFound } from "next/navigation";

import { GetSupplierDetailAction } from "@/actions/inventory/suppliers.actions";
import { BackLink, LargeTitle } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { SupplierForm } from "../../_components/SupplierForm";

export default async function EditSupplierPage({ params }: { params: Promise<{ supplierId: string }> }) {
  await loadDashboardLocale();
  const { supplierId } = await params;
  const supplier = await GetSupplierDetailAction(supplierId).catch((error: unknown) => {
    if (error instanceof Error && error.message === "المورد غير موجود") notFound();
    throw error;
  });
  const { id, name, phone, email, address, taxNumber, notes } = supplier;

  return (
    <div className="space-y-6">
      <LargeTitle eyebrow={<BackLink href={`/inventory/suppliers/${id}`}>{name}</BackLink>} title={tr("تعديل المورد")} />
      <SupplierForm supplier={{ id, name, phone, email, address, taxNumber, notes }} />
    </div>
  );
}
