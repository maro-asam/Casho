"use server";

import { revalidatePath } from "next/cache";
import { OrderSource, OrderStatus, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications/in-app";
import { queueLowStockEmails } from "@/lib/notifications/email/store-alerts";
import { NotificationType } from "@prisma/client";
import { assertCanSellInBranch, assertPosPermission, requirePosContext } from "@/lib/pos/pos-context";
import { changeBranchStock, getBranchQuantities } from "@/lib/inventory/branch-stock";
import { PosError, posResult, type PosResult } from "@/lib/pos/errors";
import { scanCandidates } from "@/lib/pos/barcode";
import { POS_PAYMENT_METHODS } from "@/lib/pos/cash";

/** Replaces Product.stock (store-wide) with what this branch actually has. */
async function withBranchStock<T extends { id: string; stock: number }>(branchId: string, products: T[]): Promise<T[]> {
  const qty = await getBranchQuantities(prisma, branchId, products.map((p) => p.id));
  return products.map((p) => ({ ...p, stock: qty.get(p.id) ?? 0 }));
}

// ─── Product Search ───────────────────────────────────────────

export async function SearchPosProductsAction(query: string, categoryId?: string) {
  const ctx = await requirePosContext();

  const where = {
    storeId: ctx.storeId,
    isActive: true,
    ...(categoryId ? { categoryId } : {}),
    ...(query.trim()
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            { sku: { contains: query, mode: "insensitive" as const } },
            { barcode: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const products = await prisma.product.findMany({
    where,
    select: {
      id: true,
      name: true,
      image: true,
      price: true,
      costPrice: true,
      stock: true,
      lowStockThreshold: true,
      sku: true,
      barcode: true,
      categoryId: true,
      category: { select: { name: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    take: 60,
  });
  return withBranchStock(ctx.branch.id, products);
}

export async function GetPosCategoriesAction() {
  const ctx = await requirePosContext();

  return prisma.category.findMany({
    where: { storeId: ctx.storeId },
    select: { id: true, name: true, _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
}

const POS_PRODUCT_SELECT = {
  id: true,
  name: true,
  image: true,
  price: true,
  costPrice: true,
  stock: true,
  lowStockThreshold: true,
  sku: true,
  barcode: true,
} as const;

/**
 * The product a scanned or typed code belongs to: its barcode or SKU, ignoring
 * case, spaces and an Arabic keyboard layout (lib/pos/barcode.ts). A variant's
 * barcode (products imported from Shopify / WooCommerce keep theirs on the
 * variant) finds its product. An exact match wins over a case-insensitive one.
 */
export async function FindProductByBarcodeAction(barcode: string) {
  const ctx = await requirePosContext();
  const codes = scanCandidates(barcode);
  if (!codes.length) return null;

  const anyCase = (field: "barcode" | "sku") => codes.map((code) => ({ [field]: { equals: code, mode: "insensitive" as const } }));
  const matches = await prisma.product.findMany({
    where: { storeId: ctx.storeId, isActive: true, OR: [...anyCase("barcode"), ...anyCase("sku")] },
    select: POS_PRODUCT_SELECT,
    orderBy: { updatedAt: "desc" },
    take: 10,
  });
  let product: (typeof matches)[number] | undefined =
    matches.find((p) => codes.includes(p.barcode ?? "")) ??
    matches.find((p) => codes.includes(p.sku ?? "")) ??
    matches[0];

  if (!product) {
    const variant = await prisma.productVariant.findFirst({
      where: { storeId: ctx.storeId, isActive: true, product: { isActive: true }, OR: [...anyCase("barcode"), ...anyCase("sku")] },
      select: { product: { select: POS_PRODUCT_SELECT } },
      orderBy: { updatedAt: "desc" },
    });
    product = variant?.product;
  }
  return product ? (await withBranchStock(ctx.branch.id, [product]))[0] : null;
}

// ─── Hold Orders ──────────────────────────────────────────────

export type HeldCartItem = {
  productId: string;
  name: string;
  image: string;
  price: number;
  costPrice: number;
  quantity: number;
  discountAmount: number;
  stock: number;
  sku?: string;
};

export type HeldCartData = {
  items: HeldCartItem[];
  invoiceDiscount: { type: "percentage" | "fixed"; value: number } | null;
  customer: { id?: string; name: string; phone: string } | null;
  note: string;
};

export async function HoldOrderAction(input: {
  label?: string;
  cartData: HeldCartData;
}): Promise<PosResult<{ id: string }>> {
  return posResult(() => holdOrder(input));
}

async function holdOrder(input: { label?: string; cartData: HeldCartData }) {
  const ctx = await requirePosContext("pos.sell");
  if (!input.cartData.items.length) throw new PosError("السلة فارغة");

  const itemCount = input.cartData.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = input.cartData.items.reduce(
    (sum, i) => sum + i.price * i.quantity - i.discountAmount,
    0,
  );

  const held = await prisma.posHeldOrder.create({
    data: {
      storeId: ctx.storeId,
      branchId: ctx.branch.id,
      cashierId: ctx.userId,
      label: input.label?.trim().slice(0, 60) || `طلب ${new Date().toLocaleTimeString("ar-EG", { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" })}`,
      cartData: input.cartData as object,
      itemCount,
      total: subtotal,
    },
    select: { id: true },
  });

  revalidatePath("/pos");
  return held;
}

export async function GetHeldOrdersAction() {
  const ctx = await requirePosContext("pos.sell");

  return prisma.posHeldOrder.findMany({
    where: { storeId: ctx.storeId, branchId: ctx.branch.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      label: true,
      note: true,
      itemCount: true,
      total: true,
      createdAt: true,
      cashier: { select: { name: true } },
    },
  });
}

/**
 * Puts a held cart back on the till with today's prices and this branch's stock:
 * a product switched off since is dropped, a price that moved is updated (the
 * sale would refuse the old one), and quantities are capped at what's left.
 */
export async function ResumeHeldOrderAction(heldOrderId: string): Promise<PosResult<HeldCartData & { changed: boolean }>> {
  return posResult(async () => {
    const ctx = await requirePosContext("pos.sell");

    const held = await prisma.posHeldOrder.findFirst({
      where: { id: heldOrderId, storeId: ctx.storeId, branchId: ctx.branch.id },
      select: { id: true, cartData: true },
    });
    if (!held) throw new PosError("الطلب المعلق غير موجود — يمكن حد تاني رجّعه");

    const data = held.cartData as HeldCartData;
    const ids = [...new Set(data.items.map((i) => i.productId))];
    const products = await withBranchStock(
      ctx.branch.id,
      await prisma.product.findMany({ where: { id: { in: ids }, storeId: ctx.storeId, isActive: true }, select: POS_PRODUCT_SELECT }),
    );
    const byId = new Map(products.map((p) => [p.id, p]));

    let changed = false;
    const items: HeldCartItem[] = [];
    for (const item of data.items) {
      const p = byId.get(item.productId);
      if (!p || p.stock <= 0) {
        changed = true;
        continue;
      }
      const price = Math.round(p.price * 100);
      const quantity = Math.min(item.quantity, p.stock);
      if (price !== item.price || quantity !== item.quantity) changed = true;
      items.push({
        ...item,
        name: p.name,
        image: p.image,
        price,
        costPrice: Math.round((p.costPrice ?? 0) * 100),
        quantity,
        stock: p.stock,
        discountAmount: Math.min(item.discountAmount, price * quantity),
      });
    }

    // Claim it: two registers resuming the same held cart — only one gets it.
    const claimed = await prisma.posHeldOrder.deleteMany({ where: { id: held.id } });
    if (claimed.count === 0) throw new PosError("الطلب المعلق اترجع من جهاز تاني");

    revalidatePath("/pos");
    return { ...data, items, changed };
  });
}

export async function DeleteHeldOrderAction(heldOrderId: string) {
  const ctx = await requirePosContext("pos.sell");

  await prisma.posHeldOrder.deleteMany({
    where: { id: heldOrderId, storeId: ctx.storeId, branchId: ctx.branch.id },
  });
  revalidatePath("/pos");
  return { success: true };
}

// ─── Complete POS Sale ────────────────────────────────────────

export type PosCartItem = {
  productId: string;
  name: string;
  price: number;
  costPrice: number;
  quantity: number;
  discountAmount: number;
};

export type SplitPaymentEntry = {
  paymentMethod: string;
  amount: number;
  reference?: string;
};

export async function CompletePOSSaleAction(input: {
  /** Kept for older clients; the sale always goes to the cashier's own open shift. */
  shiftId?: string;
  cartItems: PosCartItem[];
  invoiceDiscount: { type: "percentage" | "fixed"; value: number } | null;
  payments: SplitPaymentEntry[];
  customer?: { name: string; phone: string };
  notes?: string;
}): Promise<PosResult<{ orderId: string; total: number }>> {
  return posResult(() => completeSale(input));
}

async function completeSale(input: Parameters<typeof CompletePOSSaleAction>[0]) {
  const ctx = await requirePosContext("pos.sell");
  const { userId, storeId } = ctx;

  if (input.cartItems.length === 0) throw new PosError("السلة فارغة");

  // The shift (and so the branch) comes from the server, never from the client.
  const shift = ctx.shift;
  if (!shift) throw new PosError("افتح وردية الأول عشان تقدر تبيع");
  if (input.shiftId && input.shiftId !== shift.id) throw new PosError("الوردية دي مش ورديتك المفتوحة — حدّث الصفحة");
  assertCanSellInBranch(ctx);
  const branchId = shift.branchId;

  // Verify products, prices and stock in DB (don't trust client)
  const productIds = [...new Set(input.cartItems.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, storeId, isActive: true },
    select: { id: true, price: true, costPrice: true, name: true, lowStockThreshold: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));
  const settings = await prisma.storeSettings.findUnique({ where: { storeId }, select: { defaultLowStockThreshold: true } });
  const defaultThreshold = settings?.defaultLowStockThreshold ?? 5;
  const branchStock = await getBranchQuantities(prisma, branchId, productIds);

  const wanted = new Map<string, number>();
  for (const item of input.cartItems) {
    const product = productMap.get(item.productId);
    if (!product) throw new PosError(`"${item.name}" مبقاش متاح للبيع — شيله من الفاتورة`);
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) throw new PosError("كمية غير صالحة");
    if (item.price !== Math.round(product.price * 100)) {
      throw new PosError(`سعر "${product.name}" اتغير لـ ${product.price} ج — شيله من الفاتورة وضيفه تاني`);
    }
    if (!Number.isInteger(item.discountAmount) || item.discountAmount < 0 || item.discountAmount > item.price * item.quantity) {
      throw new PosError(`خصم غير صالح على "${product.name}"`);
    }
    wanted.set(item.productId, (wanted.get(item.productId) ?? 0) + item.quantity);
  }
  for (const [productId, qty] of wanted) {
    const available = branchStock.get(productId) ?? 0;
    if (available < qty) {
      throw new PosError(`المخزون غير كافٍ في الفرع للمنتج: ${productMap.get(productId)!.name} (متاح: ${available})`);
    }
  }

  // Calculate totals
  const subtotal = input.cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity - item.discountAmount,
    0,
  );

  let invoiceDiscountAmount = 0;
  if (input.invoiceDiscount) {
    if (input.invoiceDiscount.type === "percentage") {
      const pct = Math.min(100, Math.max(0, input.invoiceDiscount.value));
      invoiceDiscountAmount = Math.round(subtotal * (pct / 100));
    } else {
      invoiceDiscountAmount = Math.min(Math.max(0, Math.round(input.invoiceDiscount.value * 100)), subtotal);
    }
  }

  const itemDiscounts = input.cartItems.reduce((sum, i) => sum + i.discountAmount, 0);
  const totalDiscount = itemDiscounts + invoiceDiscountAmount;
  // A discount on the line or the invoice needs its own permission.
  if (totalDiscount > 0) assertPosPermission(ctx, "pos.discount");
  const total = Math.max(0, subtotal - invoiceDiscountAmount);

  const costTotal = input.cartItems.reduce((sum, item) => {
    const cost = productMap.get(item.productId)!.costPrice;
    return sum + Math.round((cost ?? 0) * 100) * item.quantity;
  }, 0);
  const profitTotal = total - costTotal;

  // Validate payments cover the total
  if (!input.payments.length && total > 0) throw new PosError("اختار طريقة الدفع");
  if (input.payments.some((p) => !Number.isInteger(p.amount) || p.amount < 0)) throw new PosError("مبلغ دفع غير صالح");
  if (input.payments.some((p) => !(POS_PAYMENT_METHODS as readonly string[]).includes(p.paymentMethod))) throw new PosError("طريقة دفع غير معروفة");
  const totalPaid = input.payments.reduce((sum, p) => sum + p.amount, 0);
  // Only cash can be over-paid (the change goes back); a card or wallet pays the amount due at most.
  if (input.payments.filter((p) => p.paymentMethod !== "cash").reduce((s, p) => s + p.amount, 0) > total) {
    throw new PosError("المدفوع بالكارت أو المحفظة أكبر من الإجمالي");
  }
  if (totalPaid < total) {
    throw new PosError(`المبلغ المدفوع (${(totalPaid / 100).toFixed(2)}) أقل من الإجمالي (${(total / 100).toFixed(2)})`);
  }

  // Determine primary payment method label
  const primaryPayment = input.payments[0]?.paymentMethod ?? "cash";

  const lowStock: { id: string; name: string; left: number; threshold: number }[] = [];

  const order = await prisma.$transaction(async (tx) => {
    // Create the order
    const created = await tx.order.create({
      data: {
        guestSessionId: `pos-${userId}-${Date.now()}`,
        storeId,
        branchId,
        source: OrderSource.POS,
        status: OrderStatus.PAID,
        paymentMethod: primaryPayment,
        paymentStatus: "PAID",
        paidAt: new Date(),
        paymentProvider: "POS",
        subtotal,
        shipping: 0,
        discount: totalDiscount,
        total,
        costTotal,
        profitTotal,
        notes: input.notes,
        fullName: input.customer?.name ?? "عميل نقدي",
        phone: input.customer?.phone ?? "-",
        address: "بيع مباشر",
        cashierId: userId,
        posShiftId: shift.id,
        items: {
          create: input.cartItems.map((item) => {
            const dbProduct = productMap.get(item.productId)!;
            // null (not 0) when the product has no cost, so reports don't show 100% margin.
            const costPiasters = dbProduct.costPrice == null ? null : Math.round(dbProduct.costPrice * 100);
            const itemProfit =
              costPiasters === null ? null : item.price * item.quantity - item.discountAmount - costPiasters * item.quantity;
            return {
              productId: item.productId,
              price: item.price,
              costPrice: costPiasters,
              profitAmount: itemProfit,
              discountAmount: item.discountAmount,
              quantity: item.quantity,
            };
          }),
        },
        splitPayments: {
          create: input.payments.map((p) => ({
            paymentMethod: p.paymentMethod,
            amount: p.amount,
            reference: p.reference,
          })),
        },
      },
      select: { id: true, total: true },
    });

    // Take stock from this branch only. Conditional: another register in the same
    // branch may have sold the last pieces meanwhile.
    for (const [productId, quantity] of wanted) {
      const product = productMap.get(productId)!;
      const moved = await changeBranchStock(tx, { storeId, branchId, productId, delta: -quantity, requireAvailable: true });
      if (!moved) {
        throw new PosError(`الكمية المطلوبة من "${product.name}" مبقتش متاحة في الفرع`);
      }

      await tx.stockMovement.create({
        data: {
          storeId,
          branchId,
          productId,
          type: StockMovementType.SALE,
          quantity: -quantity,
          stockBefore: moved.before,
          stockAfter: moved.after,
          reference: created.id,
          note: `بيع POS — فاتورة #${created.id.slice(-6).toUpperCase()}`,
          userId,
        },
      });

      const threshold = product.lowStockThreshold ?? defaultThreshold;
      if (moved.after <= threshold) lowStock.push({ id: productId, name: product.name, left: moved.after, threshold });
    }

    await tx.posShift.update({
      where: { id: shift.id },
      data: {
        totalSales: { increment: total },
        totalDiscount: { increment: totalDiscount },
        transactionCount: { increment: 1 },
      },
    });

    return created;
  });

  // Low stock notifications for the store owner (createNotification never throws)
  queueLowStockEmails(
    storeId,
    lowStock.map((p) => ({ id: p.id, name: p.name, stock: p.left, branchName: ctx.branch.name })),
  );
  for (const p of lowStock) {
    await createNotification({
      storeId,
      type: p.left <= 0 ? NotificationType.OUT_OF_STOCK : NotificationType.LOW_STOCK,
      title: p.left <= 0 ? `نفد المخزون — ${ctx.branch.name}` : `تنبيه مخزون منخفض — ${ctx.branch.name}`,
      message:
        p.left <= 0
          ? `المنتج "${p.name}" خلص من فرع ${ctx.branch.name}.`
          : `المنتج "${p.name}" وصل للحد الأدنى في فرع ${ctx.branch.name} (${p.left} قطعة متبقية).`,
      href: `/dashboard/products/${p.id}/edit`,
      data: { productId: p.id, stock: p.left, branchId },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard/products");
  revalidatePath("/pos");

  return { orderId: order.id, total: order.total };
}

// ─── Get POS Order (for receipt) ─────────────────────────────

export async function GetPOSOrderAction(orderId: string) {
  const ctx = await requirePosContext();

  return prisma.order.findFirst({
    where: { id: orderId, storeId: ctx.storeId, source: "POS", branchId: { in: ctx.branches.map((b) => b.id) } },
    include: {
      items: {
        include: {
          product: { select: { id: true, name: true, image: true, sku: true } },
        },
      },
      splitPayments: true,
      cashierUser: { select: { id: true, name: true } },
      branch: { select: { id: true, name: true, address: true, phone: true } },
    },
  });
}

// ─── Low Stock (current branch) ───────────────────────────────

export async function GetLowStockProductsAction() {
  const ctx = await requirePosContext();

  const settings = await prisma.storeSettings.findUnique({
    where: { storeId: ctx.storeId },
    select: { defaultLowStockThreshold: true },
  });
  const defaultThreshold = settings?.defaultLowStockThreshold ?? 5;

  return prisma.$queryRaw<
    { id: string; name: string; stock: number; threshold: number; image: string }[]
  >`
    SELECT p.id, p.name, COALESCE(bi.quantity, 0) AS stock,
           COALESCE(p."lowStockThreshold", ${defaultThreshold}) as threshold,
           p.image
    FROM "Product" p
    LEFT JOIN "BranchInventory" bi
      ON bi."productId" = p.id AND bi."branchId" = ${ctx.branch.id} AND bi."variantId" IS NULL
    WHERE p."storeId" = ${ctx.storeId}
      AND p."isActive" = true
      AND COALESCE(bi.quantity, 0) <= COALESCE(p."lowStockThreshold", ${defaultThreshold})
    ORDER BY stock ASC
    LIMIT 20
  `;
}
