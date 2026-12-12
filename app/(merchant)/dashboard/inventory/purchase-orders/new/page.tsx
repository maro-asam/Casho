import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/inventory/purchase-orders">
          <Button variant="ghost" size="sm" className="gap-1">
            <ArrowRight className="size-4 ltr:-scale-x-100" />
            {tr("طلبات الشراء")}
          </Button>
        </Link>
        <h1 className="text-xl font-bold">{tr("طلب شراء جديد")}</h1>
      </div>
      <NewPOForm
        suppliers={suppliersData.items}
        branches={branches}
        products={products}
      />
    </div>
  );
}
