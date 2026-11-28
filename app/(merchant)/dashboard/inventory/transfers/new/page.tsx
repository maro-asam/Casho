import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GetBranchesAction } from "@/actions/inventory/branches.actions";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { dashboardStoreWhere } from "@/lib/store/store-guard";
import { prisma } from "@/lib/prisma";
import { NewTransferForm } from "../_components/NewTransferForm";
import { tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

async function getProducts() {
  const store = await prisma.store.findFirst({ where: await dashboardStoreWhere("manage_inventory"), select: { id: true } });
  if (!store) return [];
  return prisma.product.findMany({
    where: { storeId: store.id, isActive: true, stock: { gt: 0 } },
    select: { id: true, name: true, image: true, sku: true, stock: true },
    orderBy: { name: "asc" },
    take: 500,
  });
}

export default async function NewTransferPage() {
  await loadDashboardLocale();
  await requireUserId();
  const [branches, products] = await Promise.all([GetBranchesAction(), getProducts()]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/inventory/transfers">
          <Button variant="ghost" size="sm" className="gap-1">
            <ArrowRight className="size-4 ltr:-scale-x-100" />
            {tr("التحويلات")}
          </Button>
        </Link>
        <h1 className="text-xl font-bold">{tr("تحويل مخزون جديد")}</h1>
      </div>
      {branches.length < 2 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">
            {tr("تحتاج إلى فرعين على الأقل لإنشاء تحويل.")}
          </p>
          <Link href="/dashboard/inventory/branches">
            <Button className="mt-4">{tr("إدارة الفروع")}</Button>
          </Link>
        </div>
      ) : (
        <NewTransferForm branches={branches} products={products} />
      )}
    </div>
  );
}
