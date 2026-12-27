import Link from "next/link";
import { BackLink, LargeTitle } from "@/components/saas-page";
import { GetBranchesAction } from "@/actions/inventory/branches.actions";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { dashboardStoreWhere } from "@/lib/store/store-guard";
import { NewAdjustmentForm } from "./_components/NewAdjustmentForm";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

async function getProducts() {
  const store = await prisma.store.findFirst({ where: await dashboardStoreWhere("inventory.update"), select: { id: true } });
  if (!store) return { products: [], branchStock: {} };
  const products = await prisma.product.findMany({
    where: { storeId: store.id, isActive: true },
    select: { id: true, name: true, image: true, sku: true, stock: true },
    orderBy: { name: "asc" },
    take: 500,
  });
  const rows = await prisma.branchInventory.findMany({
    where: { storeId: store.id, variantId: null, productId: { in: products.map((p) => p.id) } },
    select: { productId: true, branchId: true, quantity: true },
  });
  const branchStock: Record<string, Record<string, number>> = {};
  for (const r of rows) (branchStock[r.productId] ??= {})[r.branchId] = r.quantity;
  return { products, branchStock };
}

export default async function NewAdjustmentPage() {
  await loadDashboardLocale();
  await requireUserId();
  const [branches, { products, branchStock }] = await Promise.all([
    GetBranchesAction(),
    getProducts(),
  ]);

  return (
    <div className="space-y-6">
      <LargeTitle
        eyebrow={<BackLink href="/inventory/adjustments">{tr("التسويات")}</BackLink>}
        title={tr("تسوية مخزون جديدة")}
        />
      <NewAdjustmentForm branches={branches.filter((b) => b.isActive)} products={products} branchStock={branchStock} />
    </div>
  );
}
