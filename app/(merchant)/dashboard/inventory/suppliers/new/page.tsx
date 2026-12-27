import Link from "next/link";
import { BackLink, LargeTitle } from "@/components/saas-page";
import { SupplierForm } from "../_components/SupplierForm";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export default async function NewSupplierPage() {
  await loadDashboardLocale();
  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory/suppliers">{tr("الموردون")}</BackLink>}
        title={tr("مورد جديد")}
        />
      <SupplierForm />
    </div>
  );
}
