import Link from "next/link";
import { BackLink, LargeTitle } from "@/components/saas-page";
import { GetSuppliersAction } from "@/actions/inventory/suppliers.actions";
import { GetBranchesAction } from "@/actions/inventory/branches.actions";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { dashboardStoreWhere } from "@/lib/store/store-guard";
import { prisma } from "@/lib/prisma";
import { NewPOForm } from "../_components/NewPOForm";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

async function getProducts() {
  const store = await prisma.store.findFirst({ where: await dashboardStoreWhere("inventory.receive"), select: { id: true } });
  if (!store) return [];
  return prisma.product.findMany({
    where: { storeId: store.id, isActive: true },
    select: { id: true, name: true, image: true, sku: true, stock: true, costPrice: true },
    orderBy: { name: "asc" },
    take: 500,
  });
}

export default async function NewPOPage() {
  await loadDashboardLocale();
  await requireUserId();
  const [suppliersData, branches, products] = await Promise.all([
    GetSuppliersAction({ pageSize: 100 }),
    GetBranchesAction(),
    getProducts(),
  ]);

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory/purchase-orders">{tr("طلبات الشراء")}</BackLink>}
        title={tr("طلب شراء جديد")}
        />
      <NewPOForm
        suppliers={suppliersData.items}
        branches={branches}
        products={products}
      />
    </div>
  );
}
